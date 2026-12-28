import DodoPayments from "dodopayments";

export type DodoEnvironment = "test_mode" | "live_mode";

/** Live mode only when the env says so. A missing value stays on the test API. */
export function dodoEnvironment(): DodoEnvironment {
  return process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode"
    ? "live_mode"
    : "test_mode";
}

export function premiumProductId(): string | null {
  const id = process.env.DODO_PREMIUM_PRODUCT_ID?.trim();
  return id || null;
}

/**
 * Built per call so a process that receives keys after boot (tests, a late
 * env load) does not keep a client constructed without them.
 */
export function getDodoClient(): DodoPayments {
  return new DodoPayments({
    bearerToken: process.env.DODO_PAYMENTS_API_KEY,
    webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY,
    environment: dodoEnvironment(),
  });
}

export type WebhookHeaders = {
  "webhook-id": string;
  "webhook-signature": string;
  "webhook-timestamp": string;
};

export function unwrapWebhook(rawBody: string, headers: WebhookHeaders) {
  return getDodoClient().webhooks.unwrap(rawBody, { headers });
}
