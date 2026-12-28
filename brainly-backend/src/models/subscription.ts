import { Schema, model, Document } from "mongoose";

/** Dodo subscription statuses. Access is derived from these, never stored as a plan flag. */
export const SUBSCRIPTION_STATUSES = [
  "pending",
  "active",
  "on_hold",
  "paused",
  "cancelled",
  "failed",
  "expired",
  "past_due",
] as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];

export interface ISubscription extends Document {
  clerkUserId: string;
  dodoCustomerId?: string;
  /** Absent until Dodo has created the subscription. Sparse so pending rows can coexist. */
  dodoSubscriptionId?: string;
  dodoProductId?: string;
  status: SubscriptionStatus;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  pastDueEndsAt: Date | null;
  /** Webhook timestamp. An older event must not overwrite a newer status. */
  lastEventAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    clerkUserId: {
      type: String,
      required: true,
      unique: true,
    },
    dodoCustomerId: {
      type: String,
    },
    dodoSubscriptionId: {
      type: String,
      unique: true,
      sparse: true,
    },
    dodoProductId: {
      type: String,
    },
    status: {
      type: String,
      enum: SUBSCRIPTION_STATUSES,
      required: true,
      default: "pending",
    },
    currentPeriodEnd: {
      type: Date,
      default: null,
    },
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },
    pastDueEndsAt: {
      type: Date,
      default: null,
    },
    lastEventAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

export const Subscription = model<ISubscription>("Subscription", subscriptionSchema);

/**
 * Premium is on for `active` and for `past_due` until the grace deadline,
 * and for `cancelled` until the period that was already paid for ends.
 * `on_hold`, `paused`, `expired`, and `failed` are free.
 */
export const isPremium = (
  subscription: Pick<
    ISubscription,
    "status" | "currentPeriodEnd" | "pastDueEndsAt"
  > | null,
  now: Date = new Date(),
): boolean => {
  if (!subscription) return false;

  if (subscription.status === "active") return true;

  if (subscription.status === "past_due") {
    return subscription.pastDueEndsAt != null && subscription.pastDueEndsAt > now;
  }

  if (subscription.status === "cancelled") {
    return subscription.currentPeriodEnd != null && subscription.currentPeriodEnd > now;
  }

  return false;
};
