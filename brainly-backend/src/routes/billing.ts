import { Router, Request, Response } from "express";
import { requireAuth, getAuth } from "../middlewares/auth.js";
import { User } from "../models/user.js";
import { Subscription } from "../models/subscription.js";
import { unwrapWebhook, type WebhookHeaders } from "../services/dodo.js";
import {
  applyBillingEvent,
  billingSnapshot,
  createCheckout,
  createGuestCheckout,
  createPortalLink,
  recordWebhook,
  webhookAlreadyProcessed,
  type BillingWebhook,
} from "../services/billing.js";
import type { CheckoutPlan } from "../services/dodo.js";

const router = Router();

function headerValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function rawBody(body: unknown): string {
  if (Buffer.isBuffer(body)) return body.toString("utf8");
  if (typeof body === "string") return body;
  return "";
}

function eventInstant(event: BillingWebhook, headerTimestamp: string): Date | null {
  if (event.timestamp) {
    const parsed = new Date(event.timestamp);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }

  if (/^\d+$/.test(headerTimestamp)) {
    const seconds = Number(headerTimestamp);
    return new Date(seconds * 1000);
  }

  return null;
}

/**
 * Dodo posts here with a signature over the raw bytes. Mount this with
 * `express.raw` before `express.json`, and do not put it behind Clerk.
 * Premium is granted only from this handler, never from the checkout return URL.
 */
export async function billingWebhook(req: Request, res: Response) {
  if (!process.env.DODO_PAYMENTS_WEBHOOK_KEY) {
    console.error("DODO_PAYMENTS_WEBHOOK_KEY is not set");
    return res.status(500).json({ msg: "Billing is not configured" });
  }

  const webhookId = headerValue(req.headers["webhook-id"]);
  if (!webhookId) {
    return res.status(400).json({ msg: "Missing webhook-id" });
  }

  const headers: WebhookHeaders = {
    "webhook-id": webhookId,
    "webhook-signature": headerValue(req.headers["webhook-signature"]),
    "webhook-timestamp": headerValue(req.headers["webhook-timestamp"]),
  };

  let event: BillingWebhook;
  try {
    event = unwrapWebhook(rawBody(req.body), headers) as BillingWebhook;
  } catch (error) {
    console.error("Dodo webhook signature failed", error);
    return res.status(401).json({ msg: "Invalid signature" });
  }

  try {
    if (await webhookAlreadyProcessed(webhookId)) {
      return res.status(200).json({ received: true });
    }

    const eventAt = eventInstant(event, headers["webhook-timestamp"]);
    if (!eventAt) {
      throw new Error("Webhook has no timestamp");
    }

    await applyBillingEvent(event, eventAt);
    await recordWebhook(webhookId, event.type);
    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Dodo webhook processing failed", error);
    return res.status(500).json({ msg: "Webhook processing failed" });
  }
}

router.post("/checkout/guest", async (req: Request, res: Response) => {
  const plan = req.body?.plan;
  if (plan !== "monthly" && plan !== "lifetime") {
    return res.status(400).json({ msg: "Choose monthly or lifetime" });
  }

  try {
    const checkoutUrl = await createGuestCheckout(plan);
    return res.json({ checkoutUrl });
  } catch (error) {
    console.error("Dodo guest checkout failed", error);
    return res.status(502).json({ msg: "Could not start checkout" });
  }
});

router.post("/checkout", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) {
    return res.status(401).json({ msg: "Not authenticated" });
  }

  try {
    const user = await User.findOne({ clerkUserId: userId });
    if (!user?.email) {
      return res.status(409).json({ msg: "Sync the user before checkout" });
    }

    const plan = req.body?.plan;
    if (plan !== "monthly" && plan !== "lifetime") {
      return res.status(400).json({ msg: "Choose monthly or lifetime" });
    }

    const checkoutUrl = await createCheckout(
      userId,
      user.email,
      plan as CheckoutPlan,
      user.username,
    );
    return res.json({ checkoutUrl });
  } catch (error) {
    console.error("Dodo checkout failed", error);
    return res.status(502).json({ msg: "Could not start checkout" });
  }
});

router.post("/portal", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) {
    return res.status(401).json({ msg: "Not authenticated" });
  }

  try {
    const subscription = await Subscription.findOne({ clerkUserId: userId });
    if (!subscription?.dodoCustomerId) {
      return res.status(409).json({ msg: "No subscription to manage" });
    }

    const portalUrl = await createPortalLink(subscription.dodoCustomerId);
    return res.json({ portalUrl });
  } catch (error) {
    console.error("Dodo portal failed", error);
    return res.status(502).json({ msg: "Could not open the billing portal" });
  }
});

router.get("/me", requireAuth(), async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  if (!userId) {
    return res.status(401).json({ msg: "Not authenticated" });
  }

  try {
    const billing = await billingSnapshot(userId);
    return res.json(billing);
  } catch (error) {
    console.error("Billing snapshot failed", error);
    return res.status(500).json({ msg: "Could not load billing" });
  }
});

export default router;
