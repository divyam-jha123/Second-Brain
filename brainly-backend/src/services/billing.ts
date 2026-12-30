import { Notes } from "../models/notes.js";
import { SaveUsage } from "../models/saveUsage.js";
import {
  Subscription,
  SUBSCRIPTION_STATUSES,
  isPremium,
  type SubscriptionStatus,
} from "../models/subscription.js";
import { WebhookEvent } from "../models/webhookEvent.js";
import {
  getDodoClient,
  lifetimeProductId,
  monthlyProductId,
  productIdForPlan,
  type CheckoutPlan,
} from "./dodo.js";

/** Events that carry a subscription snapshot. Anything else is acknowledged and ignored. */
export const SUBSCRIPTION_EVENT_TYPES = [
  "subscription.active",
  "subscription.updated",
  "subscription.renewed",
  "subscription.plan_changed",
  "subscription.past_due",
  "subscription.on_hold",
  "subscription.paused",
  "subscription.unpaused",
  "subscription.cancelled",
  "subscription.expired",
  "subscription.failed",
  "subscription.reactivated",
] as const;

const FREE_NOTE_LIMIT_DEFAULT = 50;

export function freeNoteLimit(): number {
  const raw = process.env.FREE_NOTE_LIMIT;
  if (raw == null || raw.trim() === "") return FREE_NOTE_LIMIT_DEFAULT;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 0) return FREE_NOTE_LIMIT_DEFAULT;
  return parsed;
}

/**
 * Lifetime successful saves. The first read seeds the counter from notes that
 * still exist, because deletes made before this counter shipped were not recorded.
 * After that, only a successful save increases it.
 */
export async function lifetimeSaveCount(clerkUserId: string): Promise<number> {
  const existing = await SaveUsage.findOne({ clerkUserId });
  if (existing) return existing.savesUsed;
  return seedSaveUsage(clerkUserId);
}

async function seedSaveUsage(clerkUserId: string): Promise<number> {
  const counted = await Notes.countDocuments({ userId: clerkUserId });
  try {
    const created = await SaveUsage.create({ clerkUserId, savesUsed: counted });
    return created.savesUsed;
  } catch (error) {
    if (!isDuplicateKey(error)) throw error;
    const row = await SaveUsage.findOne({ clerkUserId });
    return row?.savesUsed ?? counted;
  }
}

export type ReserveResult =
  | { allowed: true; savesUsed: number }
  | { allowed: false; savesUsed: number; limit: number };

/**
 * Hold one save before the note is written.
 * Free accounts stop at the cap. Premium is not capped, and the counter still
 * increases so a later return to free does not start over at zero.
 */
export async function reserveSave(clerkUserId: string): Promise<ReserveResult> {
  await lifetimeSaveCount(clerkUserId);
  const subscription = await Subscription.findOne({ clerkUserId });
  const premium = isPremium(subscription, new Date());

  if (premium) {
    const updated = await SaveUsage.findOneAndUpdate(
      { clerkUserId },
      { $inc: { savesUsed: 1 } },
      { new: true },
    );
    return { allowed: true, savesUsed: updated?.savesUsed ?? 0 };
  }

  const limit = freeNoteLimit();
  const updated = await SaveUsage.findOneAndUpdate(
    { clerkUserId, savesUsed: { $lt: limit } },
    { $inc: { savesUsed: 1 } },
    { new: true },
  );
  if (!updated) {
    const row = await SaveUsage.findOne({ clerkUserId });
    return { allowed: false, savesUsed: row?.savesUsed ?? limit, limit };
  }
  return { allowed: true, savesUsed: updated.savesUsed };
}

/** Give the held save back when the note itself failed to write. */
export async function releaseSave(clerkUserId: string): Promise<void> {
  await SaveUsage.updateOne(
    { clerkUserId, savesUsed: { $gt: 0 } },
    { $inc: { savesUsed: -1 } },
  );
}

/** Where Dodo sends the browser after checkout or the customer portal. */
export function appReturnUrl(): string {
  const base = (
    process.env.APP_URL ||
    process.env.CORS_ORIGINS?.split(",")[0] ||
    "http://localhost:5173"
  )
    .trim()
    .replace(/\/$/, "");
  return `${base}/dashboard`;
}

export type BillingMe = {
  plan: "free" | "premium";
  /** Which paid product is on. Null on the free plan. */
  interval: "monthly" | "lifetime" | null;
  status: SubscriptionStatus | null;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  /** Present for a monthly plan. Null on free and lifetime. */
  renewal: {
    periodStart: Date | null;
    periodEnd: Date | null;
    amountCents: number | null;
    cardBrand: string | null;
    cardLastFour: string | null;
  } | null;
  /** Successful saves ever made. Deletes do not reduce this. */
  noteCount: number;
  /** Null when Premium, because new saves are not capped. */
  noteLimit: number | null;
  entitlements: {
    extension: boolean;
    unlimitedNotes: boolean;
    weeklyAdvice: boolean;
  };
};

export async function billingSnapshot(clerkUserId: string): Promise<BillingMe> {
  const found = await Subscription.findOne({ clerkUserId });
  const subscription = await rememberCycle(found);
  const premium = isPremium(subscription, new Date());
  const monthly = premium && !subscription?.lifetime;
  const noteCount = await lifetimeSaveCount(clerkUserId);

  return {
    plan: premium ? "premium" : "free",
    interval: !premium ? null : subscription?.lifetime ? "lifetime" : "monthly",
    status: subscription?.status ?? null,
    currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
    renewal: monthly
      ? {
          periodStart: subscription?.previousBillingDate ?? null,
          periodEnd: subscription?.currentPeriodEnd ?? null,
          amountCents: subscription?.chargeAmount ?? null,
          cardBrand: subscription?.cardNetwork ?? null,
          cardLastFour: subscription?.cardLastFour ?? null,
        }
      : null,
    noteCount,
    noteLimit: premium ? null : freeNoteLimit(),
    entitlements: {
      extension: premium,
      unlimitedNotes: premium,
      weeklyAdvice: premium,
    },
  };
}

export async function createCheckout(
  clerkUserId: string,
  email: string,
  plan: CheckoutPlan,
  name?: string,
) {
  const productId = productIdForPlan(plan);
  if (!productId) {
    const variable = plan === "lifetime" ? "DODO_LIFETIME_PRODUCT_ID" : "DODO_MONTHLY_PRODUCT_ID";
    throw new Error(`${variable} is not set`);
  }

  const session = await getDodoClient().checkoutSessions.create({
    product_cart: [{ product_id: productId, quantity: 1 }],
    customer: name ? { email, name } : { email },
    metadata: { clerkUserId },
    return_url: appReturnUrl(),
  });

  if (!session.checkout_url) {
    throw new Error("Dodo checkout session did not return a url");
  }

  return session.checkout_url;
}

export async function createPortalLink(dodoCustomerId: string) {
  const session = await getDodoClient().customers.customerPortal.create(dodoCustomerId, {
    return_url: appReturnUrl(),
  });

  if (!session.link) {
    throw new Error("Dodo customer portal did not return a link");
  }

  return session.link;
}

type SubscriptionEventData = {
  subscription_id?: string;
  product_id?: string;
  status?: string;
  metadata?: Record<string, string> | null;
  customer?: { customer_id?: string } | null;
  customer_id?: string;
  next_billing_date?: string | null;
  previous_billing_date?: string | null;
  recurring_pre_tax_amount?: number;
  cancel_at_next_billing_date?: boolean;
  past_due_ends_at?: string | null;
};

export type SubscriptionWebhook = {
  type: string;
  timestamp?: string;
  data?: SubscriptionEventData;
};

export type ApplyOutcome = "applied" | "ignored" | "stale";

function isSubscriptionStatus(value: unknown): value is SubscriptionStatus {
  return (
    typeof value === "string" &&
    (SUBSCRIPTION_STATUSES as readonly string[]).includes(value)
  );
}

function asDate(value: unknown): Date | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

/**
 * Upsert the subscription from a verified webhook.
 * The Clerk user comes only from metadata we set at checkout.
 * An event older than `lastEventAt` does not change the row.
 */
export async function applySubscriptionEvent(
  event: SubscriptionWebhook,
  eventAt: Date,
): Promise<ApplyOutcome> {
  if (!(SUBSCRIPTION_EVENT_TYPES as readonly string[]).includes(event.type)) {
    return "ignored";
  }

  const data = event.data ?? {};
  const expectedProduct = monthlyProductId();
  if (!expectedProduct) {
    throw new Error("DODO_MONTHLY_PRODUCT_ID is not set");
  }
  if (data.product_id !== expectedProduct) {
    return "ignored";
  }

  let clerkUserId = data.metadata?.clerkUserId;
  if (typeof clerkUserId !== "string" || clerkUserId.length === 0) {
    // A cancel from the billing portal often omits the checkout metadata.
    // The subscription id was stored when the plan first became active.
    if (!data.subscription_id) return "ignored";
    const known = await Subscription.findOne({
      dodoSubscriptionId: data.subscription_id,
    });
    clerkUserId = known?.clerkUserId;
  }
  if (typeof clerkUserId !== "string" || clerkUserId.length === 0) {
    return "ignored";
  }

  if (!data.subscription_id || !isSubscriptionStatus(data.status)) {
    throw new Error(`Subscription webhook ${event.type} is missing id or status`);
  }

  const current = await Subscription.findOne({ clerkUserId });
  const currentEventAt = asDate(current?.lastEventAt);
  if (currentEventAt && currentEventAt.getTime() > eventAt.getTime()) {
    return "stale";
  }

  const customerId = data.customer?.customer_id || data.customer_id;

  await Subscription.findOneAndUpdate(
    { clerkUserId },
    {
      $set: {
        clerkUserId,
        ...(customerId ? { dodoCustomerId: customerId } : {}),
        dodoSubscriptionId: data.subscription_id,
        dodoProductId: data.product_id,
        status: data.status,
        currentPeriodEnd: asDate(data.next_billing_date),
        previousBillingDate: asDate(data.previous_billing_date),
        ...(typeof data.recurring_pre_tax_amount === "number"
          ? { chargeAmount: data.recurring_pre_tax_amount }
          : {}),
        cancelAtPeriodEnd: Boolean(data.cancel_at_next_billing_date),
        pastDueEndsAt:
          data.status === "past_due" ? asDate(data.past_due_ends_at) : null,
        lastEventAt: eventAt,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  );

  return "applied";
}

type PaymentEventData = {
  payment_id?: string;
  metadata?: Record<string, string> | null;
  customer?: { customer_id?: string } | null;
  product_cart?: Array<{ product_id?: string }> | null;
  card_last_four?: string | null;
  card_network?: string | null;
  total_amount?: number;
};

type RefundEventData = {
  payment_id?: string;
  is_partial?: boolean;
};

export type BillingWebhook = SubscriptionWebhook & {
  data?: SubscriptionEventData & PaymentEventData & RefundEventData;
};

/**
 * One-time Lifetime Access. Subscription payments have an empty cart, so they
 * fall through to the subscription events.
 */
export async function applyLifetimePayment(
  event: BillingWebhook,
  eventAt: Date,
): Promise<ApplyOutcome> {
  if (event.type !== "payment.succeeded") return "ignored";

  const lifetimeProduct = lifetimeProductId();
  if (!lifetimeProduct) {
    throw new Error("DODO_LIFETIME_PRODUCT_ID is not set");
  }

  const data = event.data ?? {};
  const boughtLifetime = (data.product_cart ?? []).some(
    (item) => item.product_id === lifetimeProduct,
  );
  if (!boughtLifetime) return "ignored";

  const clerkUserId = data.metadata?.clerkUserId;
  if (typeof clerkUserId !== "string" || clerkUserId.length === 0) {
    return "ignored";
  }
  if (!data.payment_id) {
    throw new Error("Lifetime payment webhook is missing payment_id");
  }

  const current = await Subscription.findOne({ clerkUserId });
  const currentEventAt = asDate(current?.lastEventAt);
  if (currentEventAt && currentEventAt.getTime() > eventAt.getTime()) {
    return "stale";
  }

  const customerId = data.customer?.customer_id;

  await Subscription.findOneAndUpdate(
    { clerkUserId },
    {
      $set: {
        clerkUserId,
        lifetime: true,
        dodoLifetimePaymentId: data.payment_id,
        dodoProductId: lifetimeProduct,
        ...(customerId ? { dodoCustomerId: customerId } : {}),
        lastEventAt: eventAt,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
  );

  return "applied";
}

/** A full refund of the lifetime payment removes that access. A partial refund does not. */
export async function applyLifetimeRefund(
  event: BillingWebhook,
  eventAt: Date,
): Promise<ApplyOutcome> {
  if (event.type !== "refund.succeeded") return "ignored";

  const data = event.data ?? {};
  if (data.is_partial || !data.payment_id) return "ignored";

  const current = await Subscription.findOne({ dodoLifetimePaymentId: data.payment_id });
  if (!current?.lifetime) return "ignored";

  const currentEventAt = asDate(current.lastEventAt);
  if (currentEventAt && currentEventAt.getTime() > eventAt.getTime()) {
    return "stale";
  }

  await Subscription.findOneAndUpdate(
    { clerkUserId: current.clerkUserId },
    { $set: { lifetime: false, lastEventAt: eventAt } },
  );

  return "applied";
}

/** Keep the card from a successful payment so the plan page can name the next charge. */
async function rememberCard(event: BillingWebhook) {
  const data = event.data ?? {};
  const clerkUserId = data.metadata?.clerkUserId;
  if (typeof clerkUserId !== "string" || !data.card_last_four) return;

  await Subscription.updateOne(
    { clerkUserId },
    {
      $set: {
        cardLastFour: data.card_last_four,
        ...(data.card_network ? { cardNetwork: data.card_network } : {}),
        ...(typeof data.total_amount === "number" ? { chargeAmount: data.total_amount } : {}),
      },
    },
  );
}

/**
 * Fill the billing period and card from Dodo when a webhook has not stored them yet.
 * A miss leaves the row as it is. The plan page still draws the cycle from the end date.
 */
async function rememberCycle<T extends {
  clerkUserId: string;
  lifetime?: boolean | null;
  dodoSubscriptionId?: string | null;
  dodoCustomerId?: string | null;
  previousBillingDate?: Date | null;
  cardLastFour?: string | null;
} | null>(subscription: T): Promise<T> {
  if (!subscription?.dodoSubscriptionId || subscription.lifetime) return subscription;

  try {
    const client = getDodoClient();
    const patch: Record<string, unknown> = {};

    const remote = await client.subscriptions.retrieve(subscription.dodoSubscriptionId);
    const start = asDate(remote.previous_billing_date);
    const end = asDate(remote.next_billing_date);
    if (start) patch.previousBillingDate = start;
    if (end) patch.currentPeriodEnd = end;
    if (isSubscriptionStatus(remote.status)) patch.status = remote.status;
    patch.cancelAtPeriodEnd = Boolean(remote.cancel_at_next_billing_date);
    if (typeof remote.recurring_pre_tax_amount === "number") {
      patch.chargeAmount = remote.recurring_pre_tax_amount;
    }

    if (!subscription.cardLastFour && subscription.dodoCustomerId) {
      const page = await client.payments.list({
        customer_id: subscription.dodoCustomerId,
        page_size: 10,
      });
      const payment = page.items.find((item) => item.card_last_four);
      if (payment?.card_last_four) {
        patch.cardLastFour = payment.card_last_four;
        if (payment.card_network) patch.cardNetwork = payment.card_network;
        if (typeof payment.total_amount === "number") patch.chargeAmount = payment.total_amount;
      }
    }

    if (Object.keys(patch).length === 0) return subscription;
    const updated = await Subscription.findOneAndUpdate(
      { clerkUserId: subscription.clerkUserId },
      { $set: patch },
      { new: true },
    );
    return (updated ?? subscription) as T;
  } catch (error) {
    console.error("Could not refresh the billing cycle", error);
    return subscription;
  }
}

export async function applyBillingEvent(
  event: BillingWebhook,
  eventAt: Date,
): Promise<ApplyOutcome> {
  if (event.type === "payment.succeeded") {
    await rememberCard(event);
    return applyLifetimePayment(event, eventAt);
  }
  if (event.type === "refund.succeeded") return applyLifetimeRefund(event, eventAt);
  return applySubscriptionEvent(event, eventAt);
}

/** Record a delivery only after the subscription write has succeeded. */
export async function recordWebhook(webhookId: string, type: string) {
  try {
    await WebhookEvent.create({
      webhookId,
      type,
      processedAt: new Date(),
    });
  } catch (error) {
    if (isDuplicateKey(error)) return;
    throw error;
  }
}

export async function webhookAlreadyProcessed(webhookId: string) {
  const existing = await WebhookEvent.findOne({ webhookId });
  return existing != null;
}

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}
