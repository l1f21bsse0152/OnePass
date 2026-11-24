import mongoose from "mongoose";

import OnePassSubscription from "../models/onepass-subscription.model.js";
import PassPlan from "../models/pass-plan.model.js";

class PassPurchaseError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = "PassPurchaseError";
    this.statusCode = statusCode;
  }
}

export const purchaseDemoPass = async ({
  travelerId,
  planId,
  idempotencyKey
}) => {
  if (process.env.NODE_ENV !== "development") {
    throw new PassPurchaseError("Demo pass purchases are unavailable.", 404);
  }

  if (!mongoose.isValidObjectId(travelerId)) {
    throw new PassPurchaseError("Invalid user ID.");
  }

  if (!mongoose.isValidObjectId(planId)) {
    throw new PassPurchaseError("Invalid pass plan ID.");
  }

  if (
    typeof idempotencyKey !== "string" ||
    !idempotencyKey.trim() ||
    idempotencyKey.trim().length > 128
  ) {
    throw new PassPurchaseError(
      "A valid Idempotency-Key header is required."
    );
  }

  const normalizedKey = idempotencyKey.trim();
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const existing = await OnePassSubscription.findOne({
        traveler: travelerId,
        idempotencyKey: normalizedKey
      }).session(session);

      if (existing) {
        if (existing.plan.toString() !== planId) {
          throw new PassPurchaseError(
            "Idempotency key was already used for another pass plan.",
            409
          );
        }

        result = { subscription: existing, duplicate: true };
        return;
      }

      const plan = await PassPlan.findOne({
        _id: planId,
        active: true,
        demoOnly: true
      }).session(session);

      if (!plan) {
        throw new PassPurchaseError("Demo pass plan not found.", 404);
      }

      const pointsRemaining = plan.includedPoints + plan.bonusPoints;
      if (
        !Number.isSafeInteger(pointsRemaining) ||
        pointsRemaining <= 0 ||
        !Number.isSafeInteger(plan.durationDays) ||
        plan.durationDays <= 0
      ) {
        throw new PassPurchaseError(
          "Demo pass plan configuration is invalid.",
          500
        );
      }

      const startsAt = new Date();
      const expiresAt = new Date(
        startsAt.getTime() + plan.durationDays * 24 * 60 * 60 * 1000
      );
      const [subscription] = await OnePassSubscription.create(
        [
          {
            traveler: travelerId,
            plan: plan._id,
            status: "active",
            startsAt,
            expiresAt,
            pointsRemaining,
            idempotencyKey: normalizedKey
          }
        ],
        { session }
      );

      result = { subscription, plan, duplicate: false };
    });

    return result;
  } catch (error) {
    if (error?.code === 11000) {
      const existing = await OnePassSubscription.findOne({
        traveler: travelerId,
        idempotencyKey: normalizedKey
      });

      if (existing?.plan?.toString() === planId) {
        return { subscription: existing, duplicate: true };
      }

      if (existing) {
        throw new PassPurchaseError(
          "Idempotency key was already used for another pass plan.",
          409
        );
      }
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const cancelDemoPass = async ({ travelerId, subscriptionId }) => {
  if (process.env.NODE_ENV !== "development") {
    throw new PassPurchaseError("Demo pass cancellation is unavailable.", 404);
  }

  if (!mongoose.isValidObjectId(travelerId)) {
    throw new PassPurchaseError("Invalid user ID.");
  }

  if (!mongoose.isValidObjectId(subscriptionId)) {
    throw new PassPurchaseError("Invalid pass subscription ID.");
  }

  const subscription = await OnePassSubscription.findOneAndUpdate(
    {
      _id: subscriptionId,
      traveler: travelerId,
      status: "active"
    },
    { $set: { status: "revoked" } },
    { new: true }
  );

  if (subscription) {
    return { subscription, duplicate: false };
  }

  const existing = await OnePassSubscription.findOne({
    _id: subscriptionId,
    traveler: travelerId
  });

  if (!existing) {
    throw new PassPurchaseError("Active pass not found.", 404);
  }

  if (existing.status === "revoked") {
    return { subscription: existing, duplicate: true };
  }

  throw new PassPurchaseError("This pass is not active.", 409);
};

export { PassPurchaseError };
