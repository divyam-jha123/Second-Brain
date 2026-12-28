import { Schema, model, Document } from "mongoose";

/**
 * How many times this person has successfully saved something.
 * Deletes do not reduce it. The free plan stops new saves at the cap;
 * Premium keeps saving and the counter still moves up.
 */
export interface ISaveUsage extends Document {
  clerkUserId: string;
  savesUsed: number;
  createdAt: Date;
  updatedAt: Date;
}

const saveUsageSchema = new Schema<ISaveUsage>(
  {
    clerkUserId: {
      type: String,
      required: true,
      unique: true,
    },
    savesUsed: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true },
);

export const SaveUsage = model<ISaveUsage>("SaveUsage", saveUsageSchema);
