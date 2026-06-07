import { isMongoReady } from "../utils/mongoReady.js";
import { Booking } from "../models/booking.js";
import { ActivityLog } from "../models/activityLog.js";
import { AppError } from "../middleware/error.js";

const getDashboardStats = async (req, res, next) => {
  try {
    if (!isMongoReady()) {
      return next(new AppError("Database unavailable. MongoDB connection is required.", 503));
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const totalBookings = await Booking.countDocuments({ isDeleted: false });
    const todayBookings = await Booking.countDocuments({
      isDeleted: false,
      createdAt: { $gte: startOfToday },
    });
    const confirmedBookings = await Booking.countDocuments({
      isDeleted: false,
      bookingStatus: "Confirmed",
    });
    const pendingBookings = await Booking.countDocuments({
      isDeleted: false,
      bookingStatus: "Pending",
    });
    const revenueResult = await Booking.aggregate([
      { $match: { isDeleted: false, bookingStatus: { $ne: "Cancelled" } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const recentBookings = await Booking.find({ isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(6);
    const recentLogs = await ActivityLog.find().sort({ timestamp: -1 }).limit(10);

    res.status(200).json({
      success: true,
      stats: {
        totalBookings,
        todayBookings,
        confirmedBookings,
        pendingBookings,
        totalRevenue: revenueResult[0]?.total || 0,
        recentBookings,
        recentLogs,
        revenueByStatus: {},
      },
    });
  } catch (err) {
    next(err);
  }
};

export { getDashboardStats };
