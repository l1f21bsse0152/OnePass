import OnePassSubscription from "../models/onepass-subscription.model.js";
import PassPlan from "../models/pass-plan.model.js";
import {
  cancelDemoPass as revokeDemoPass,
  purchaseDemoPass as createDemoPass,
  PassPurchaseError
} from "../services/pass.service.js";

export const listPassPlans = async (req, res) => {
  try {
    const plans = await PassPlan.find({ active: true })
      .sort({ duration: 1, includedPoints: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "OnePass packages retrieved successfully.",
      data: { plans }
    });
  } catch (error) {
    console.error("OnePass package retrieval error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve OnePass packages."
    });
  }
};

export const getMyPassStatus = async (req, res) => {
  try {
    const now = new Date();
    const subscriptions = await OnePassSubscription.find({
      traveler: req.user.id,
      status: "active",
      startsAt: { $lte: now },
      expiresAt: { $gt: now }
    })
      .populate("plan", "code name duration includedPoints bonusPoints")
      .sort({ expiresAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "OnePass pass status retrieved successfully.",
      data: {
        hasActivePass: subscriptions.length > 0,
        subscriptions
      }
    });
  } catch (error) {
    console.error("OnePass pass status error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve OnePass pass status."
    });
  }
};

export const purchaseDemoPass = async (req, res) => {
  try {
    const result = await createDemoPass({
      travelerId: req.user.id,
      planId: req.body?.planId,
      idempotencyKey: req.get("Idempotency-Key")
    });

    return res.status(result.duplicate ? 200 : 201).json({
      success: true,
      message: result.duplicate
        ? "This demo pass was already activated."
        : "Demo pass activated. No payment was taken.",
      data: result
    });
  } catch (error) {
    if (error instanceof PassPurchaseError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    console.error("OnePass demo purchase error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to activate the demo pass."
    });
  }
};

export const cancelDemoPass = async (req, res) => {
  try {
    const result = await revokeDemoPass({
      travelerId: req.user.id,
      subscriptionId: req.params.subscriptionId
    });

    return res.status(200).json({
      success: true,
      message: result.duplicate
        ? "This demo pass was already cancelled."
        : "Demo pass cancelled. Remaining pass points are no longer available.",
      data: result
    });
  } catch (error) {
    if (error instanceof PassPurchaseError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }

    console.error("OnePass demo pass cancellation error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to cancel the demo pass."
    });
  }
};
