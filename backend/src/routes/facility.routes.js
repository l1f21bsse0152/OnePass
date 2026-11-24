import express from "express";
import { protect, requireRole } from "../middleware/auth.middleware.js";
import {
  listFacilities,
  getFacility,
  buyFacilityPackage,
  getMyFacilityPackages,
  cancelMyFacilityPackage
} from "../controllers/facility.controller.js";

const router = express.Router();

// Public discovery endpoints
router.get("/", listFacilities);
router.get(
  "/my-packages",
  protect,
  requireRole("traveler"),
  getMyFacilityPackages
);
router.post(
  "/my-packages/:subscriptionId/cancel",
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
  cancelMyFacilityPackage
);
router.post(
  "/:id/packages/:packageType/purchase",
  protect,
  buyFacilityPackage
);
router.get("/:id", getFacility);

export default router;
