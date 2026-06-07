import mongoose, { Schema } from "mongoose";

const BagDetailSchema = new Schema(
  {
    type: { type: String, default: "" },
    weight: { type: Number, default: 0 },
  },
  { _id: false }
);

const FlightSegmentSchema = new Schema(
  {
    routeFrom: { type: String, default: "" },
    routeTo: { type: String, default: "" },
    flightDate: { type: String, default: "" },
    departureTime: { type: String, default: "" },
    arrivalDate: { type: String, default: "" },
    arrivalTime: { type: String, default: "" },
    airline: { type: String, default: "" },
    flightNumber: { type: String, default: "" },
    cabinClass: { type: String, default: "" },
    aircraft: { type: String, default: "" },
    flightDuration: { type: String, default: "" },
  },
  { _id: false }
);

const BookingSchema = new Schema(
  {
    bookingReference: { type: String, required: true, unique: true },
    passportNumber: { type: String, default: "" },
    surname: { type: String, default: "" },
    givenName: { type: String, default: "" },
    contactNumber: { type: String, default: "" },
    emailAddress: { type: String, default: "" },
    fromAirport: { type: String, default: "" },
    fromCode: { type: String, default: "" },
    fromCountry: { type: String, default: "" },
    toAirport: { type: String, default: "" },
    toCode: { type: String, default: "" },
    toCountry: { type: String, default: "" },
    departureAirport: { type: String, default: "" },
    arrivalAirport: { type: String, default: "" },
    departureDate: { type: String, default: "" },
    arrivalDate: { type: String, default: "" },
    departureTime: { type: String, default: "" },
    arrivalTime: { type: String, default: "" },
    departureDay: { type: String, default: "" },
    arrivalDay: { type: String, default: "" },
    stops: { type: Number, default: 0 },
    connectingAirports: { type: [String], default: [] },
    adults: { type: Number, default: 1 },
    children: { type: Number, default: 0 },
    infants: { type: Number, default: 0 },
    allowedBags: { type: Number, default: 0 },
    bagDetails: { type: [BagDetailSchema], default: [] },
    flightSegments: { type: [FlightSegmentSchema], default: [] },
    layoverAirport: { type: String, default: "" },
    layoverTime: { type: String, default: "" },
    amount: { type: Number, required: true, default: 0 },
    currency: { type: String, default: "USD" },
    amountInWords: { type: String, default: "" },
    trackingId: { type: String, required: true, unique: true },
    bookingStatus: {
      type: String,
      enum: ["Booked", "Confirmed", "Pending", "Cancelled", "Completed"],
      default: "Booked",
    },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

BookingSchema.index({ passportNumber: 1 });
BookingSchema.index({ surname: 1 });
BookingSchema.index({ bookingStatus: 1 });
BookingSchema.index({ isDeleted: 1 });

const Booking = mongoose.models.Booking || mongoose.model("Booking", BookingSchema);

export { Booking, BookingSchema };
