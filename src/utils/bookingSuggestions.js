const BOOKING_TEXT_FIELDS = [
  "passportNumber",
  "surname",
  "givenName",
  "contactNumber",
  "emailAddress",
  "fromAirport",
  "fromCode",
  "fromCountry",
  "toAirport",
  "toCode",
  "toCountry",
  "departureAirport",
  "arrivalAirport",
  "layoverAirport",
  "layoverTime",
  "currency",
];

const SEGMENT_TEXT_FIELDS = [
  "routeFrom",
  "routeTo",
  "airline",
  "flightNumber",
  "cabinClass",
  "aircraft",
  "flightDuration",
];

function addValue(set, value) {
  const v = String(value ?? "").trim();
  if (v) set.add(v);
}

/** Build unique suggestion lists from saved bookings (for new-ticket autocomplete). */
export function buildSuggestionsFromBookings(bookings) {
  const sets = {};

  const bucket = (key) => {
    if (!sets[key]) sets[key] = new Set();
    return sets[key];
  };

  for (const field of BOOKING_TEXT_FIELDS) {
    bucket(field);
  }
  for (const field of SEGMENT_TEXT_FIELDS) {
    bucket(`segment.${field}`);
  }
  bucket("bagWeight");

  for (const b of bookings || []) {
    for (const field of BOOKING_TEXT_FIELDS) {
      addValue(bucket(field), b[field]);
    }
    for (const seg of b.flightSegments || []) {
      for (const field of SEGMENT_TEXT_FIELDS) {
        addValue(bucket(`segment.${field}`), seg[field]);
      }
    }
    for (const bag of b.bagDetails || []) {
      if (bag?.weight) addValue(bucket("bagWeight"), bag.weight);
    }
  }

  const out = {};
  for (const [key, set] of Object.entries(sets)) {
    out[key] = [...set].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  }
  return out;
}
