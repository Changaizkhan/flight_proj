import { isMongoReady } from "../utils/mongoReady.js";
import { Booking } from "../models/booking.js";
import { ActivityLog } from "../models/activityLog.js";
import { AppError } from "../middleware/error.js";
import { numberToWords } from "../utils/numToWords.js";
import { normalizeBookingPayload } from "../utils/normalizeBooking.js";
import { sendBookingCreatedEmail, sendBookingStatusEmail } from "../services/emailService.js";
import { toPublicTrackingRecord, normalizeTrackingId } from "../utils/publicTracking.js";

function requireMongo() {
  if (!isMongoReady()) {
    throw new AppError("Database unavailable. MongoDB connection is required.", 503);
  }
}

function generateTrackingId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let randStr = "";
  for (let i = 0; i < 6; i++) {
    randStr += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TRK-${randStr}`;
}

function generateBookingReference() {
  const char = String.fromCharCode(65 + Math.floor(Math.random() * 26));
  let nums = "";
  for (let i = 0; i < 7; i++) {
    nums += Math.floor(Math.random() * 10).toString();
  }
  return `AERO-${char}${nums}`;
}

const createBooking = async (req, res, next) => {
  try {
    requireMongo();
    const bookingData = normalizeBookingPayload(req.body);
    const operator = req.user?.username || "admin";
    bookingData.bookingReference = bookingData.bookingReference || generateBookingReference();
    bookingData.trackingId = bookingData.trackingId || generateTrackingId();
    bookingData.bookingStatus = bookingData.bookingStatus || "Booked";
    bookingData.amount = Number(bookingData.amount) || 0;
    bookingData.amountInWords = numberToWords(bookingData.amount);

    const finalBooking = await Booking.create(bookingData);
    await ActivityLog.create({
      bookingId: finalBooking._id.toString(),
      bookingReference: finalBooking.bookingReference,
      trackingId: finalBooking.trackingId,
      action: "CREATE",
      details: `Ticket created for ${finalBooking.surname.toUpperCase()}, ${finalBooking.givenName}. Route Code: ${finalBooking.fromCode || "N/A"} -> ${finalBooking.toCode || "N/A"}. Assigned Tracking Code: ${finalBooking.trackingId}`,
      performedBy: operator,
    });

    const emailResult = await sendBookingCreatedEmail(finalBooking);
    let message = `Carrier ticket successfully finalized. Reference code assigned: ${finalBooking.bookingReference}`;
    if (emailResult.sent) {
      message += ` Email sent to ${emailResult.to}.`;
    } else if (emailResult.skipped) {
      message += ` Email not sent: ${emailResult.reason}.`;
    } else if (emailResult.error) {
      message += ` Email failed: ${emailResult.error}.`;
    }

    res.status(201).json({
      success: true,
      message,
      booking: finalBooking,
      email: emailResult,
    });
  } catch (err) {
    next(err);
  }
};

const getAllBookings = async (req, res, next) => {
  try {
    requireMongo();
    const { search, status, sortBy, sortOrder, page, limit } = req.query;
    const pageNum = Number(page) || 1;
    const limitNum = Number(limit) || 10;
    const skipNum = (pageNum - 1) * limitNum;
    const queryParams = { isDeleted: false };
    if (status && status !== "All") {
      queryParams.bookingStatus = status;
    }
    const searchQuery = String(search || "").trim();
    if (searchQuery) {
      const regex = new RegExp(searchQuery, "i");
      queryParams.$or = [
        { trackingId: regex },
        { bookingReference: regex },
        { surname: regex },
        { givenName: regex },
        { passportNumber: regex },
        { emailAddress: regex },
      ];
    }
    const sortField = String(sortBy || "createdAt");
    const sortDir = sortOrder === "asc" ? 1 : -1;

    const records = await Booking.find(queryParams)
      .sort({ [sortField]: sortDir })
      .skip(skipNum)
      .limit(limitNum)
      .lean();
    const totalDocs = await Booking.countDocuments(queryParams);

    res.status(200).json({
      success: true,
      bookings: records.map((b) => ({
        ...b,
        _id: b._id?.toString?.() ?? b._id,
        id: b._id?.toString?.() ?? b._id,
      })),
      total: totalDocs,
      page: pageNum,
      pages: Math.max(Math.ceil(totalDocs / limitNum), 1),
    });
  } catch (err) {
    next(err);
  }
};

const getBookingById = async (req, res, next) => {
  try {
    requireMongo();
    const { id } = req.params;
    const b = await Booking.findOne({ _id: id, isDeleted: false });
    if (!b || b.isDeleted) {
      return next(
        new AppError(
          `Ticket document reference of index "${id}" was not resolved on this cluster server.`,
          404
        )
      );
    }
    res.status(200).json({
      success: true,
      booking: b,
    });
  } catch (err) {
    next(err);
  }
};

const updateBooking = async (req, res, next) => {
  try {
    requireMongo();
    const { id } = req.params;
    const operator = req.user?.username || "admin";

    const current = await Booking.findOne({ _id: id, isDeleted: false });
    if (!current) {
      return next(new AppError(`Ticket file index "${id}" to update can not be found.`, 404));
    }
    const updates = normalizeBookingPayload({
      ...current.toObject(),
      ...req.body,
    });
    updates.amount = Number(updates.amount) || 0;
    updates.amountInWords = numberToWords(updates.amount);
    const updated = await Booking.findByIdAndUpdate(id, updates, { new: true });
    await ActivityLog.create({
      bookingId: updated._id.toString(),
      bookingReference: updated.bookingReference,
      trackingId: updated.trackingId,
      action: "UPDATE",
      details: `Passenger document files modified for ${updated.surname}. Field updates committed successfully.`,
      performedBy: operator,
    });

    res.status(200).json({
      success: true,
      message: "Flight itinerary properties mapped and processed.",
      booking: updated,
    });
  } catch (err) {
    next(err);
  }
};

const deleteBooking = async (req, res, next) => {
  try {
    requireMongo();
    const { id } = req.params;
    const operator = req.user?.username || "admin";

    const b = await Booking.findOne({ _id: id, isDeleted: false });
    if (!b) {
      return next(new AppError(`Ticket document index "${id}" can not be resolved for deletion.`, 404));
    }
    await Booking.findByIdAndUpdate(id, { isDeleted: true }, { new: true });
    await ActivityLog.create({
      bookingId: b._id.toString(),
      bookingReference: b.bookingReference,
      trackingId: b.trackingId,
      action: "DELETE",
      details: `Ticket booking document soft-deleted. File archived.`,
      performedBy: operator,
    });

    res.status(200).json({
      success: true,
      message: `Booking tracking ID: ${b.trackingId} successfully archived/deleted.`,
    });
  } catch (err) {
    next(err);
  }
};

const changeBookingStatus = async (req, res, next) => {
  try {
    requireMongo();
    const { id } = req.params;
    const { bookingStatus } = req.body;
    const operator = req.user?.username || "admin";
    const statuses = ["Booked", "Confirmed", "Pending", "Cancelled", "Completed"];
    if (!bookingStatus || !statuses.includes(bookingStatus)) {
      return next(
        new AppError(
          `Status input field "${bookingStatus}" is invalid. Provide: Booked | Confirmed | Pending | Cancelled | Completed`,
          400
        )
      );
    }

    const b = await Booking.findOne({ _id: id, isDeleted: false });
    if (!b) {
      return next(new AppError(`Ticket document index "${id}" to update was not resolved.`, 404));
    }
    const originalStatus = b.bookingStatus;
    b.bookingStatus = bookingStatus;
    await b.save();
    await ActivityLog.create({
      bookingId: b._id.toString(),
      bookingReference: b.bookingReference,
      trackingId: b.trackingId,
      action: "STATUS_CHANGE",
      details: `Flight status state migrated from [${originalStatus}] to [${bookingStatus}] by terminal user @${operator}`,
      performedBy: operator,
    });

    const plain = typeof b.toObject === "function" ? b.toObject() : { ...b };
    const emailResult = await sendBookingStatusEmail(plain, originalStatus, bookingStatus);

    let message = `Status updated to ${bookingStatus}.`;
    if (emailResult.sent) {
      message += ` Email sent to ${emailResult.to}.`;
    } else if (emailResult.skipped) {
      message += ` Email not sent: ${emailResult.reason}.`;
    } else if (emailResult.error) {
      message += ` Email failed: ${emailResult.error}.`;
    }

    res.status(200).json({
      success: true,
      message,
      booking: b,
      email: emailResult,
    });
  } catch (err) {
    next(err);
  }
};

async function findBookingByTrackingId(rawId) {
  requireMongo();
  const code = normalizeTrackingId(rawId);
  if (!code) return null;

  const exact = new RegExp(`^${code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");

  return Booking.findOne({
    isDeleted: false,
    $or: [{ trackingId: { $regex: exact } }, { bookingReference: { $regex: exact } }],
  }).lean();
}

const trackBookingByTrackingId = async (req, res, next) => {
  try {
    const code = normalizeTrackingId(req.params.trackingId);
    const b = await findBookingByTrackingId(code);
    if (!b || b.isDeleted) {
      return res.status(404).json({
        success: false,
        message: `No booking found for "${req.params.trackingId}". Use Tracking ID (TRK-...) or Booking Reference (AERO-...) from your ticket.`,
      });
    }
    const record = toPublicTrackingRecord(b);
    res.status(200).json({
      success: true,
      ...record,
      tripDetails: {
        from: b.fromAirport,
        fromCode: b.fromCode,
        to: b.toAirport,
        toCode: b.toCode,
        depDate: b.departureDate,
        arrDate: b.arrivalDate,
        depTime: b.departureTime,
        arrTime: b.arrivalTime,
        stops: b.stops,
        flightSegments: b.flightSegments,
      },
    });
  } catch (err) {
    next(err);
  }
};

const lookupTrackingPost = async (req, res, next) => {
  try {
    const code = normalizeTrackingId(req.body?.trackingId);
    if (!code) {
      return res.status(400).json({
        success: false,
        message: "trackingId is required in request body.",
      });
    }
    const b = await findBookingByTrackingId(code);
    if (!b || b.isDeleted) {
      return res.status(404).json({
        success: false,
        message: `Tracking ID "${code}" not found.`,
      });
    }
    res.status(200).json({ success: true, ...toPublicTrackingRecord(b) });
  } catch (err) {
    next(err);
  }
};

const exportBookingsCSV = async (req, res, next) => {
  try {
    requireMongo();
    const list = await Booking.find({ isDeleted: false }).sort({ createdAt: -1 });
    const headers = [
      "Booking Reference",
      "Tracking ID",
      "Passport Number",
      "Surname",
      "Given Name",
      "Contact",
      "Email",
      "Route Code",
      "departure date",
      "stops",
      "Amount",
      "Status",
      "Creation Date",
    ];
    const rows = list.map((b) => [
      `"${b.bookingReference}"`,
      `"${b.trackingId}"`,
      `"${b.passportNumber}"`,
      `"${b.surname}"`,
      `"${b.givenName}"`,
      `"${b.contactNumber}"`,
      `"${b.emailAddress}"`,
      `"${b.fromCode} -> ${b.toCode}"`,
      `"${b.departureDate}"`,
      b.stops,
      b.amount,
      `"${b.bookingStatus}"`,
      `"${b.createdAt}"`,
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=AirlineBookingDump.csv");
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
};

export {
  changeBookingStatus,
  createBooking,
  deleteBooking,
  exportBookingsCSV,
  getAllBookings,
  getBookingById,
  trackBookingByTrackingId,
  lookupTrackingPost,
  updateBooking,
};
