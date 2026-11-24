import mongoose from "mongoose";

const onePassSubscriptionSchema = new mongoose.Schema(
  {
    traveler: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PassPlan",
      required: true
    },

    status: {
      type: String,
      enum: ["active", "expired", "revoked"],
      default: "active",
      index: true
    },

    startsAt: {
      type: Date,
      required: true
    },

    expiresAt: {
      type: Date,
      required: true
    },

    pointsRemaining: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isSafeInteger
    },

    idempotencyKey: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

onePassSubscriptionSchema.index({
  traveler: 1,
  status: 1,
  expiresAt: 1
});

onePassSubscriptionSchema.index(
  { traveler: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      idempotencyKey: { $type: "string" }
    }
  }
);

const OnePassSubscription = mongoose.model(
  "OnePassSubscription",
  onePassSubscriptionSchema
);

export default OnePassSubscription;
