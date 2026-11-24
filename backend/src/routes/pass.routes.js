import express from "express";

import { protect, requireRole } from "../middleware/auth.middleware.js";
import {
  cancelDemoPass,
  getMyPassStatus,
  listPassPlans,
  purchaseDemoPass
} from "../controllers/pass.controller.js";

const router = express.Router();

router.get("/plans", listPassPlans);
router.get("/me", protect, getMyPassStatus);
router.post(
  "/demo-purchase",
  (req, res, next) => {
    if (process.env.NODE_ENV !== "development") {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found."
      });
    }

    next();
  },
  protect,
  requireRole("traveler"),
  purchaseDemoPass
);
router.post(
  "/:subscriptionId/cancel",
  (req, res, next) => {
    if (process.env.NODE_ENV !== "development") {
      return res.status(404).json({
        success: false,
        message: "Endpoint not found."
      });
    }

    next();
  },
  protect,
  requireRole("traveler"),
  cancelDemoPass
);

export default router;
