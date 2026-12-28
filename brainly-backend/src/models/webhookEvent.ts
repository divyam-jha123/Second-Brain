import { Schema, model, Document } from "mongoose";

export interface IWebhookEvent extends Document {
  /** Dodo `webhook-id`. The same id is retried; a second insert is a no-op. */
  webhookId: string;
  type: string;
  /** Stamped only after the subscription write succeeds. */
  processedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const webhookEventSchema = new Schema<IWebhookEvent>(
  {
    webhookId: {
      type: String,
      required: true,
      unique: true,
    },
    type: {
      type: String,
      required: true,
    },
    processedAt: {
      type: Date,
      required: true,
      default: () => new Date(),
    },
  },
  { timestamps: true },
);

export const WebhookEvent = model<IWebhookEvent>("WebhookEvent", webhookEventSchema);
