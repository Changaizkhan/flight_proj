import { Router } from "express";
import {
  trackBookingByTrackingId,
  lookupTrackingPost,
} from "../controllers/bookingController.js";

const router = Router();
router.post("/lookup", lookupTrackingPost);
router.get("/:trackingId", trackBookingByTrackingId);
var stdin_default = router;
export {
  stdin_default as default
};
