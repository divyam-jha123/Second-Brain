import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const userId = "user_test_1";
const productId = "pdt_premium";
const lifetimeId = "pdt_lifetime";

type SubRow = {
  clerkUserId: string;
  dodoCustomerId?: string;
  dodoSubscriptionId?: string;
  dodoProductId?: string;
  lifetime?: boolean;
  dodoLifetimePaymentId?: string;
  status?: string;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  pastDueEndsAt?: Date | null;
  lastEventAt?: Date | null;
};

const subs: SubRow[] = [];
const events: { webhookId: string; type: string }[] = [];
const users: { clerkUserId: string; email: string; username: string }[] = [];
type PendingRow = {
  _id: string;
  email: string;
  dodoCustomerId?: string;
  dodoSubscriptionId?: string;
  dodoProductId?: string;
  lifetime?: boolean;
  dodoLifetimePaymentId?: string;
  status?: string;
  currentPeriodEnd?: Date | null;
  previousBillingDate?: Date | null;
  chargeAmount?: number | null;
  cardNetwork?: string | null;
  cardLastFour?: string | null;
  cancelAtPeriodEnd?: boolean;
  pastDueEndsAt?: Date | null;
  lastEventAt?: Date | null;
  claimedAt?: Date | null;
};
const pending: PendingRow[] = [];
let noteCount = 0;
const usage: { clerkUserId: string; savesUsed: number }[] = [];

const { unwrapWebhook, checkoutCreate, portalCreate } = vi.hoisted(() => ({
  unwrapWebhook: vi.fn(),
  checkoutCreate: vi.fn(),
  portalCreate: vi.fn(),
}));

vi.mock("../src/services/dodo.js", () => ({
  unwrapWebhook,
  monthlyProductId: () => process.env.DODO_MONTHLY_PRODUCT_ID?.trim() || null,
  lifetimeProductId: () => process.env.DODO_LIFETIME_PRODUCT_ID?.trim() || null,
  productIdForPlan: (plan: string) =>
    (plan === "lifetime"
      ? process.env.DODO_LIFETIME_PRODUCT_ID
      : process.env.DODO_MONTHLY_PRODUCT_ID
    )?.trim() || null,
  getDodoClient: () => ({
    checkoutSessions: { create: checkoutCreate },
    customers: { customerPortal: { create: portalCreate } },
  }),
}));

vi.mock("../src/models/webhookEvent.js", () => ({
  WebhookEvent: {
    findOne: async (query: { webhookId: string }) =>
      events.find((event) => event.webhookId === query.webhookId) ?? null,
    create: async (doc: { webhookId: string; type: string }) => {
      if (events.some((event) => event.webhookId === doc.webhookId)) {
        const error = new Error("duplicate") as Error & { code: number };
        error.code = 11000;
        throw error;
      }
      events.push({ webhookId: doc.webhookId, type: doc.type });
      return doc;
    },
  },
}));

vi.mock("../src/models/subscription.js", async () => {
  const actual = await vi.importActual<typeof import("../src/models/subscription.js")>(
    "../src/models/subscription.js",
  );
  return {
    ...actual,
    Subscription: {
      findOne: async (query: {
        clerkUserId?: string;
        dodoLifetimePaymentId?: string;
        dodoSubscriptionId?: string;
      }) =>
        subs.find((row) => {
          if (query.clerkUserId && row.clerkUserId !== query.clerkUserId) return false;
          if (
            query.dodoLifetimePaymentId &&
            row.dodoLifetimePaymentId !== query.dodoLifetimePaymentId
          ) {
            return false;
          }
          if (
            query.dodoSubscriptionId &&
            row.dodoSubscriptionId !== query.dodoSubscriptionId
          ) {
            return false;
          }
          return Boolean(
            query.clerkUserId || query.dodoLifetimePaymentId || query.dodoSubscriptionId,
          );
        }) ?? null,
      findOneAndUpdate: async (
        query: { clerkUserId: string },
        update: { $set: SubRow },
      ) => {
        let row = subs.find((item) => item.clerkUserId === query.clerkUserId);
        if (!row) {
          row = { clerkUserId: query.clerkUserId };
          subs.push(row);
        }
        Object.assign(row, update.$set);
        return row;
      },
    },
  };
});

vi.mock("../src/models/user.js", () => ({
  User: {
    findOne: async (query: {
      clerkUserId?: string;
      email?: { $regex: string; $options: string };
    }) => {
      if (query.clerkUserId) {
        return users.find((user) => user.clerkUserId === query.clerkUserId) ?? null;
      }
      if (query.email?.$regex) {
        const pattern = new RegExp(query.email.$regex, query.email.$options);
        return users.find((user) => pattern.test(user.email)) ?? null;
      }
      return null;
    },
  },
}));

vi.mock("../src/models/pendingPurchase.js", () => ({
  PendingPurchase: {
    find: async (query: { email?: string; claimedAt?: null }) =>
      pending.filter((row) => {
        if (query.email && row.email !== query.email) return false;
        if (query.claimedAt === null && row.claimedAt != null) return false;
        return true;
      }),
    findOne: async (query: {
      dodoSubscriptionId?: string;
      dodoLifetimePaymentId?: string;
    }) =>
      pending.find((row) => {
        if (query.dodoSubscriptionId) return row.dodoSubscriptionId === query.dodoSubscriptionId;
        if (query.dodoLifetimePaymentId) {
          return row.dodoLifetimePaymentId === query.dodoLifetimePaymentId;
        }
        return false;
      }) ?? null,
    findOneAndUpdate: async (
      query: { dodoSubscriptionId?: string; dodoLifetimePaymentId?: string },
      update: { $set: Partial<PendingRow> },
      options?: { upsert?: boolean },
    ) => {
      let row = pending.find((item) => {
        if (query.dodoSubscriptionId) return item.dodoSubscriptionId === query.dodoSubscriptionId;
        if (query.dodoLifetimePaymentId) {
          return item.dodoLifetimePaymentId === query.dodoLifetimePaymentId;
        }
        return false;
      });
      if (!row) {
        if (!options?.upsert) return null;
        row = { _id: `pending_${pending.length + 1}`, email: update.$set.email ?? "" };
        pending.push(row);
      }
      Object.assign(row, update.$set);
      return row;
    },
    updateOne: async (
      query: { _id?: string; dodoLifetimePaymentId?: string },
      update: { $set: Partial<PendingRow> },
    ) => {
      const row = pending.find((item) => {
        if (query._id) return item._id === query._id;
        if (query.dodoLifetimePaymentId) {
          return item.dodoLifetimePaymentId === query.dodoLifetimePaymentId;
        }
        return false;
      });
      if (row) Object.assign(row, update.$set);
      return row;
    },
  },
}));

vi.mock("../src/models/notes.js", () => ({
  Notes: {
    countDocuments: async () => noteCount,
  },
  Links: {},
}));

vi.mock("../src/models/saveUsage.js", () => ({
  SaveUsage: {
    findOne: async (query: { clerkUserId: string }) =>
      usage.find((row) => row.clerkUserId === query.clerkUserId) ?? null,
    create: async (doc: { clerkUserId: string; savesUsed: number }) => {
      if (usage.some((row) => row.clerkUserId === doc.clerkUserId)) {
        const error = new Error("duplicate") as Error & { code: number };
        error.code = 11000;
        throw error;
      }
      const row = { clerkUserId: doc.clerkUserId, savesUsed: doc.savesUsed };
      usage.push(row);
      return row;
    },
  },
}));

const { createApp } = await import("../src/app.js");
const app = createApp();

const asUser = (req: request.Test) => req.set("x-user-id", userId);

function postWebhook(id: string, timestampHeader = "1718445600") {
  return request(app)
    .post("/billing/webhook")
    .set("webhook-id", id)
    .set("webhook-signature", "v1,test")
    .set("webhook-timestamp", timestampHeader)
    .set("content-type", "application/json")
    .send("{}");
}

describe("billing", () => {
  beforeEach(() => {
    subs.length = 0;
    events.length = 0;
    users.length = 0;
    pending.length = 0;
    usage.length = 0;
    noteCount = 0;
    unwrapWebhook.mockReset();
    checkoutCreate.mockReset();
    portalCreate.mockReset();
    process.env.DODO_PAYMENTS_WEBHOOK_KEY = "whsec_test";
    process.env.DODO_PAYMENTS_API_KEY = "dodo_test_key";
    process.env.DODO_MONTHLY_PRODUCT_ID = productId;
    process.env.DODO_LIFETIME_PRODUCT_ID = lifetimeId;
    process.env.APP_URL = "http://localhost:5173";
    process.env.FREE_NOTE_LIMIT = "50";
    users.push({
      clerkUserId: userId,
      email: "ada@example.com",
      username: "Ada",
    });
  });

  it("rejects a webhook whose signature does not verify", async () => {
    unwrapWebhook.mockImplementation(() => {
      throw new Error("bad signature");
    });

    const res = await postWebhook("wh_bad");

    expect(res.status).toBe(401);
    expect(subs).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  it("does not apply a webhook id that was already processed", async () => {
    unwrapWebhook
      .mockReturnValueOnce({
        type: "subscription.active",
        timestamp: "2026-06-15T12:00:00.000Z",
        data: subscriptionData({ status: "active" }),
      })
      .mockReturnValueOnce({
        type: "subscription.cancelled",
        timestamp: "2026-06-16T12:00:00.000Z",
        data: subscriptionData({ status: "cancelled" }),
      });

    expect((await postWebhook("wh_1")).status).toBe(200);
    expect((await postWebhook("wh_1")).status).toBe(200);

    expect(subs[0]?.status).toBe("active");
    expect(events).toHaveLength(1);
  });

  it("does not let an older timestamp downgrade a newer status", async () => {
    unwrapWebhook
      .mockReturnValueOnce({
        type: "subscription.active",
        timestamp: "2026-06-15T12:00:00.000Z",
        data: subscriptionData({ status: "active" }),
      })
      .mockReturnValueOnce({
        type: "subscription.cancelled",
        timestamp: "2026-06-01T12:00:00.000Z",
        data: subscriptionData({ status: "cancelled", cancel_at_next_billing_date: false }),
      });

    expect((await postWebhook("wh_new")).status).toBe(200);
    expect((await postWebhook("wh_old")).status).toBe(200);

    expect(subs[0]?.status).toBe("active");
    expect(subs[0]?.lastEventAt?.toISOString()).toBe("2026-06-15T12:00:00.000Z");
  });

  it("applies a cancel that no longer carries the clerk id", async () => {
    unwrapWebhook
      .mockReturnValueOnce({
        type: "subscription.active",
        timestamp: "2026-06-15T12:00:00.000Z",
        data: subscriptionData({ status: "active" }),
      })
      .mockReturnValueOnce({
        type: "subscription.cancelled",
        timestamp: "2026-06-16T12:00:00.000Z",
        data: subscriptionData({
          status: "cancelled",
          metadata: {},
          cancel_at_next_billing_date: true,
        }),
      });

    expect((await postWebhook("wh_active")).status).toBe(200);
    expect((await postWebhook("wh_cancel")).status).toBe(200);

    expect(subs[0]).toMatchObject({
      clerkUserId: userId,
      status: "cancelled",
      cancelAtPeriodEnd: true,
    });
  });

  it("ignores a subscription for a different product", async () => {
    unwrapWebhook.mockReturnValue({
      type: "subscription.active",
      timestamp: "2026-06-15T12:00:00.000Z",
      data: subscriptionData({ product_id: "pdt_other", status: "active" }),
    });

    const res = await postWebhook("wh_other");

    expect(res.status).toBe(200);
    expect(subs).toHaveLength(0);
    expect(events).toHaveLength(1);
  });

  it("stores the customer and the period from the verified subscription", async () => {
    unwrapWebhook.mockReturnValue({
      type: "subscription.past_due",
      timestamp: "2026-06-15T12:00:00.000Z",
      data: subscriptionData({
        status: "past_due",
        past_due_ends_at: "2026-06-20T00:00:00.000Z",
        cancel_at_next_billing_date: true,
      }),
    });

    const res = await postWebhook("wh_due");

    expect(res.status).toBe(200);
    expect(subs[0]).toMatchObject({
      clerkUserId: userId,
      dodoCustomerId: "cus_1",
      dodoSubscriptionId: "sub_1",
      dodoProductId: productId,
      status: "past_due",
      cancelAtPeriodEnd: true,
    });
    expect(subs[0]?.pastDueEndsAt?.toISOString()).toBe("2026-06-20T00:00:00.000Z");
  });

  it("starts checkout for the plan that was chosen", async () => {
    checkoutCreate.mockResolvedValue({ checkout_url: "https://checkout.dodopayments.com/session" });

    const monthly = await asUser(
      request(app).post("/billing/checkout").send({ plan: "monthly" }),
    );
    const lifetime = await asUser(
      request(app).post("/billing/checkout").send({ plan: "lifetime" }),
    );

    expect(monthly.status).toBe(200);
    expect(lifetime.status).toBe(200);
    expect(checkoutCreate).toHaveBeenNthCalledWith(1, {
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: { email: "ada@example.com", name: "Ada" },
      metadata: { clerkUserId: userId },
      return_url: "http://localhost:5173/dashboard",
    });
    expect(checkoutCreate).toHaveBeenNthCalledWith(2, {
      product_cart: [{ product_id: lifetimeId, quantity: 1 }],
      customer: { email: "ada@example.com", name: "Ada" },
      metadata: { clerkUserId: userId },
      return_url: "http://localhost:5173/dashboard",
    });
  });

  it("starts a landing-page checkout without an account", async () => {
    checkoutCreate.mockResolvedValue({ checkout_url: "https://checkout.dodopayments.com/guest" });

    const res = await request(app).post("/billing/checkout/guest").send({ plan: "monthly" });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ checkoutUrl: "https://checkout.dodopayments.com/guest" });
    expect(checkoutCreate).toHaveBeenCalledWith({
      product_cart: [{ product_id: productId, quantity: 1 }],
      metadata: { source: "landing" },
      return_url: "http://localhost:5173/sign-up?checkout=paid",
      cancel_url: "http://localhost:5173/",
    });
  });

  it("holds a landing-page subscription until that email signs in", async () => {
    users.length = 0;
    unwrapWebhook.mockReturnValue({
      type: "subscription.active",
      timestamp: "2026-06-15T12:00:00.000Z",
      data: subscriptionData({
        metadata: { source: "landing" },
        customer: { customer_id: "cus_1", email: "Buyer@Example.com" },
      }),
    });

    expect((await postWebhook("wh_guest")).status).toBe(200);
    expect(subs).toHaveLength(0);
    expect(pending[0]).toMatchObject({
      email: "buyer@example.com",
      dodoSubscriptionId: "sub_1",
      status: "active",
    });

    users.push({
      clerkUserId: userId,
      email: "buyer@example.com",
      username: "Buyer",
    });

    const me = await asUser(request(app).get("/billing/me"));
    expect(me.status).toBe(200);
    expect(me.body.plan).toBe("premium");
    expect(me.body.interval).toBe("monthly");
    expect(subs[0]?.clerkUserId).toBe(userId);
    expect(pending[0]?.claimedAt).toBeInstanceOf(Date);
  });

  it("attaches a landing-page payment when the email already has an account", async () => {
    unwrapWebhook.mockReturnValue({
      type: "subscription.active",
      timestamp: "2026-06-15T12:00:00.000Z",
      data: subscriptionData({
        metadata: {},
        customer: { customer_id: "cus_1", email: "ADA@example.com" },
      }),
    });

    expect((await postWebhook("wh_known_email")).status).toBe(200);
    expect(pending).toHaveLength(0);
    expect(subs[0]).toMatchObject({ clerkUserId: userId, status: "active" });
  });

  it("refuses checkout without a known plan", async () => {
    const res = await asUser(
      request(app).post("/billing/checkout").send({ product_id: "pdt_other" }),
    );

    expect(res.status).toBe(400);
    expect(checkoutCreate).not.toHaveBeenCalled();
  });

  it("grants premium from a lifetime payment and removes it on a full refund", async () => {
    unwrapWebhook.mockReturnValueOnce({
      type: "payment.succeeded",
      timestamp: "2026-06-15T12:00:00.000Z",
      data: {
        payment_id: "pay_life",
        metadata: { clerkUserId: userId },
        customer: { customer_id: "cus_1" },
        product_cart: [{ product_id: lifetimeId, quantity: 1 }],
      },
    });

    expect((await postWebhook("wh_life")).status).toBe(200);
    expect(subs[0]).toMatchObject({
      clerkUserId: userId,
      lifetime: true,
      dodoLifetimePaymentId: "pay_life",
      dodoCustomerId: "cus_1",
    });

    const me = await asUser(request(app).get("/billing/me"));
    expect(me.body.plan).toBe("premium");
    expect(me.body.interval).toBe("lifetime");

    unwrapWebhook.mockReturnValueOnce({
      type: "refund.succeeded",
      timestamp: "2026-06-16T12:00:00.000Z",
      data: { payment_id: "pay_life", is_partial: false },
    });

    expect((await postWebhook("wh_refund")).status).toBe(200);
    expect(subs[0]?.lifetime).toBe(false);

    const after = await asUser(request(app).get("/billing/me"));
    expect(after.body.plan).toBe("free");
  });

  it("ignores a subscription payment and a partial lifetime refund", async () => {
    unwrapWebhook.mockReturnValueOnce({
      type: "payment.succeeded",
      timestamp: "2026-06-15T12:00:00.000Z",
      data: {
        payment_id: "pay_sub",
        metadata: { clerkUserId: userId },
        product_cart: null,
      },
    });

    expect((await postWebhook("wh_sub_pay")).status).toBe(200);
    expect(subs).toHaveLength(0);

    subs.push({
      clerkUserId: userId,
      lifetime: true,
      dodoLifetimePaymentId: "pay_life",
      status: "pending",
      lastEventAt: new Date("2026-06-15T12:00:00.000Z"),
    });
    unwrapWebhook.mockReturnValueOnce({
      type: "refund.succeeded",
      timestamp: "2026-06-16T12:00:00.000Z",
      data: { payment_id: "pay_life", is_partial: true },
    });

    expect((await postWebhook("wh_partial")).status).toBe(200);
    expect(subs[0]?.lifetime).toBe(true);
  });

  it("refuses checkout before the user is synced", async () => {
    users.length = 0;

    const res = await asUser(request(app).post("/billing/checkout").send({}));

    expect(res.status).toBe(409);
    expect(checkoutCreate).not.toHaveBeenCalled();
  });

  it("refuses the portal until a customer id exists", async () => {
    const missing = await asUser(request(app).post("/billing/portal").send({}));
    expect(missing.status).toBe(409);

    subs.push({ clerkUserId: userId, dodoCustomerId: "cus_1", status: "active" });
    portalCreate.mockResolvedValue({ link: "https://customer.dodopayments.com/portal" });

    const res = await asUser(request(app).post("/billing/portal").send({}));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ portalUrl: "https://customer.dodopayments.com/portal" });
    expect(portalCreate).toHaveBeenCalledWith("cus_1", {
      return_url: "http://localhost:5173/dashboard",
    });
  });

  it("reports plan, usage, and entitlements from the subscription", async () => {
    noteCount = 12;
    subs.push({
      clerkUserId: userId,
      status: "active",
      currentPeriodEnd: new Date("2026-07-01T00:00:00.000Z"),
      cancelAtPeriodEnd: true,
      pastDueEndsAt: null,
      lastEventAt: new Date("2026-06-15T12:00:00.000Z"),
    });

    const res = await asUser(request(app).get("/billing/me"));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      plan: "premium",
      interval: "monthly",
      status: "active",
      renewal: expect.objectContaining({
        periodStart: null,
        amountCents: null,
        cardBrand: null,
        cardLastFour: null,
      }),
      cancelAtPeriodEnd: true,
      noteCount: 12,
      noteLimit: null,
      entitlements: {
        extension: true,
        unlimitedNotes: true,
        weeklyAdvice: true,
      },
    });
  });

  it("reports the free cap when the user has never subscribed", async () => {
    noteCount = 4;

    const res = await asUser(request(app).get("/billing/me"));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      plan: "free",
      interval: null,
      renewal: null,
      status: null,
      noteCount: 4,
      noteLimit: 50,
      entitlements: {
        extension: false,
        unlimitedNotes: false,
        weeklyAdvice: false,
      },
    });
  });
});

function subscriptionData(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    subscription_id: "sub_1",
    product_id: productId,
    status: "active",
    metadata: { clerkUserId: userId },
    customer: { customer_id: "cus_1" },
    next_billing_date: "2026-07-01T00:00:00.000Z",
    cancel_at_next_billing_date: false,
    ...overrides,
  };
}
