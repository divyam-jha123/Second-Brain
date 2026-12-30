import { Schema, model, Document } from "mongoose";
import type { SubscriptionStatus } from "./subscription.js";

/**
 * A landing-page payment that arrived before an account existed.
 * Claimed when someone signs in with the same email.
 */
export interface IPendingPurchase extends Document {
  email: string;
  dodoCustomerId?: string;
  dodoSubscriptionId?: string;
  dodoProductId?: string;
  lifetime?: boolean;
  dodoLifetimePaymentId?: string;
  status?: SubscriptionStatus;
  currentPeriodEnd?: Date | null;
  previousBillingDate?: Date | null;
  chargeAmount?: number | null;
  cardNetwork?: string | null;
  cardLastFour?: string | null;
  cancelAtPeriodEnd?: boolean;
  pastDueEndsAt?: Date | null;
  lastEventAt?: Date | null;
  claimedAt?: Date | null;
}

const pendingPurchaseSchema = new Schema<IPendingPurchase>(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    dodoCustomerId: { type: String },
    dodoSubscriptionId: { type: String, unique: true, sparse: true },
    dodoProductId: { type: String },
    lifetime: { type: Boolean, default: false },
    dodoLifetimePaymentId: { type: String, unique: true, sparse: true },
    status: { type: String },
    currentPeriodEnd: { type: Date, default: null },
    previousBillingDate: { type: Date, default: null },
    chargeAmount: { type: Number, default: null },
    cardNetwork: { type: String, default: null },
    cardLastFour: { type: String, default: null },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    pastDueEndsAt: { type: Date, default: null },
    lastEventAt: { type: Date, default: null },
    claimedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const PendingPurchase = model<IPendingPurchase>(
  "PendingPurchase",
  pendingPurchaseSchema,
);
