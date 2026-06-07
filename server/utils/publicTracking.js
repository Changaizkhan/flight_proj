import { numberToWords } from "./numToWords.js";

function dayNameFromDate(iso) {
  if (!iso || typeof iso !== "string") return "";
  const d = new Date(iso.trim());
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { weekday: "long" });
}

function airportLabel(name, code) {
  const n = String(name || "").trim();
  const c = String(code || "").trim();
  if (n && c) return `${n} (${c})`;
  return n || c;
}

/** Fill derivable gaps for the public tracking API (does not invent PII). */
function enrichForPublic(b) {
  const segments = Array.isArray(b.flightSegments) ? b.flightSegments : [];
  const first = segments[0];
  const last = segments[segments.length - 1] || first;

  if (!b.departureAirport && (b.fromAirport || b.fromCode)) {
    b.departureAirport = airportLabel(b.fromAirport, b.fromCode);
  }
  if (!b.arrivalAirport && (b.toAirport || b.toCode)) {
    b.arrivalAirport = airportLabel(b.toAirport, b.toCode);
  }

  if (!b.departureDate && first?.flightDate) b.departureDate = first.flightDate;
  if (!b.arrivalDate && last?.arrivalDate) b.arrivalDate = last.arrivalDate;
  if (!b.departureTime && first?.departureTime) b.departureTime = first.departureTime;
  if (!b.arrivalTime && last?.arrivalTime) b.arrivalTime = last.arrivalTime;

  if (!b.departureDay && b.departureDate) b.departureDay = dayNameFromDate(b.departureDate);
  if (!b.arrivalDay && b.arrivalDate) b.arrivalDay = dayNameFromDate(b.arrivalDate);

  const connecting = Array.isArray(b.connectingAirports)
    ? b.connectingAirports.filter(Boolean)
    : [];
  if (!connecting.length && b.layoverAirport) {
    b.connectingAirports = [b.layoverAirport];
  }
  if (!b.layoverAirport && connecting.length) {
    b.layoverAirport = connecting.join(", ");
  }

  const amount = Number(b.amount ?? 0);
  if (!b.amountInWords && amount >= 0) {
    b.amountInWords = numberToWords(amount);
  }

  return b;
}

/** Full booking payload for public tracking page (all client fields). */
export function toPublicTrackingRecord(booking) {
  const raw = typeof booking.toObject === "function" ? booking.toObject() : { ...booking };
  const b = enrichForPublic(raw);

  const connectingAirports = Array.isArray(b.connectingAirports)
    ? b.connectingAirports.filter(Boolean)
    : [];

  return {
    trackingId: b.trackingId || "",
    bookingReference: b.bookingReference || "",
    bookingStatus: b.bookingStatus || "",

    passportNumber: b.passportNumber || "",
    surname: b.surname || "",
    givenName: b.givenName || "",
    contactNumber: b.contactNumber || "",
    emailAddress: b.emailAddress || "",

    passenger: {
      passportNumber: b.passportNumber || "",
      surname: b.surname || "",
      givenName: b.givenName || "",
      contactNumber: b.contactNumber || "",
      emailAddress: b.emailAddress || "",
      displayName: [b.givenName, b.surname].filter(Boolean).join(" ") || "Passenger",
    },

    fromAirport: b.fromAirport || "",
    fromCode: b.fromCode || "",
    fromCountry: b.fromCountry || "",
    toAirport: b.toAirport || "",
    toCode: b.toCode || "",
    toCountry: b.toCountry || "",
    departureAirport: b.departureAirport || "",
    arrivalAirport: b.arrivalAirport || "",
    layoverAirport: b.layoverAirport || "",
    layoverTime: b.layoverTime || "",

    route: {
      fromAirport: b.fromAirport || "",
      fromCode: b.fromCode || "",
      fromCountry: b.fromCountry || "",
      toAirport: b.toAirport || "",
      toCode: b.toCode || "",
      toCountry: b.toCountry || "",
      departureAirport: b.departureAirport || "",
      arrivalAirport: b.arrivalAirport || "",
      layoverAirport: b.layoverAirport || "",
      layoverTime: b.layoverTime || "",
      label: `${b.fromCode || "—"} → ${b.toCode || "—"}`,
    },

    departureDate: b.departureDate || "",
    arrivalDate: b.arrivalDate || "",
    departureTime: b.departureTime || "",
    arrivalTime: b.arrivalTime || "",
    departureDay: b.departureDay || "",
    arrivalDay: b.arrivalDay || "",
    stops: b.stops ?? 0,
    connectingAirports,
    adults: b.adults ?? 1,
    children: b.children ?? 0,
    infants: b.infants ?? 0,

    schedule: {
      departureDate: b.departureDate || "",
      arrivalDate: b.arrivalDate || "",
      departureTime: b.departureTime || "",
      arrivalTime: b.arrivalTime || "",
      departureDay: b.departureDay || "",
      arrivalDay: b.arrivalDay || "",
      stops: b.stops ?? 0,
      connectingAirports,
      adults: b.adults ?? 1,
      children: b.children ?? 0,
      infants: b.infants ?? 0,
    },

    flightSegments: (b.flightSegments || []).map((seg) => ({
      routeFrom: seg.routeFrom || "",
      routeTo: seg.routeTo || "",
      flightDate: seg.flightDate || "",
      departureTime: seg.departureTime || "",
      arrivalDate: seg.arrivalDate || "",
      arrivalTime: seg.arrivalTime || "",
      airline: seg.airline || "",
      flightNumber: seg.flightNumber || "",
      cabinClass: seg.cabinClass || "",
      aircraft: seg.aircraft || "",
      flightDuration: seg.flightDuration || "",
    })),

    allowedBags: b.allowedBags ?? 0,
    bagDetails: (b.bagDetails || []).map((bag) => ({
      weight: bag.weight ?? 0,
    })),

    baggage: {
      allowedBags: b.allowedBags ?? 0,
      bagDetails: (b.bagDetails || []).map((bag) => ({
        weight: bag.weight ?? 0,
      })),
    },

    amount: b.amount ?? 0,
    currency: b.currency || "USD",
    amountInWords:
      b.amountInWords ||
      (b.amount != null && b.amount !== "" ? numberToWords(Number(b.amount)) : ""),

    pricing: {
      amount: b.amount ?? 0,
      currency: b.currency || "USD",
      bookingStatus: b.bookingStatus || "",
    },

    updatedAt: b.updatedAt,
    createdAt: b.createdAt,
  };
}

export function normalizeTrackingId(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}
