import { Router } from "express";
import {
  createBooking,
  getAllBookings,
  getBookingById,
  updateBooking,
  deleteBooking,
  changeBookingStatus,
  exportBookingsCSV,
} from "../controllers/bookingController.js";
import { requireAdmin } from "../middleware/auth.js";

const router = Router();
router.get("/export/csv", requireAdmin, exportBookingsCSV);
router.post("/", requireAdmin, createBooking);
router.get("/", requireAdmin, getAllBookings);
router.get("/:id", requireAdmin, getBookingById);
router.put("/:id", requireAdmin, updateBooking);
router.delete("/:id", requireAdmin, deleteBooking);
router.patch("/:id/status", requireAdmin, changeBookingStatus);

export default router;
