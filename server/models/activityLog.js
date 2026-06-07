import mongoose, { Schema } from "mongoose";
const ActivityLogSchema = new Schema({
  bookingId: { type: String },
  bookingReference: { type: String },
  trackingId: { type: String },
  action: { type: String, required: true },
  details: { type: String, required: true },
  performedBy: { type: String, required: true, default: "System" },
  timestamp: { type: Date, required: true, default: Date.now }
});
ActivityLogSchema.index({ bookingId: 1 });
ActivityLogSchema.index({ action: 1 });
ActivityLogSchema.index({ timestamp: -1 });
const ActivityLog = mongoose.models.ActivityLog || mongoose.model("ActivityLog", ActivityLogSchema);
export {
  ActivityLog,
  ActivityLogSchema
};
