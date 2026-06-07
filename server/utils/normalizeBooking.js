/** Fill missing fields so MongoDB save never blocks on empty form input */
export function normalizeBookingPayload(data) {
  const segments = Array.isArray(data.flightSegments) ? data.flightSegments : [];
  const normalizedSegments =
    segments.length > 0
      ? segments.map((seg) => ({
          routeFrom: String(seg?.routeFrom ?? "").trim(),
          routeTo: String(seg?.routeTo ?? "").trim(),
          flightDate: String(seg?.flightDate ?? "").trim(),
          departureTime: String(seg?.departureTime ?? "").trim(),
          arrivalDate: String(seg?.arrivalDate ?? "").trim(),
          arrivalTime: String(seg?.arrivalTime ?? "").trim(),
          airline: String(seg?.airline ?? "").trim(),
          flightNumber: String(seg?.flightNumber ?? "").trim(),
          cabinClass: String(seg?.cabinClass ?? "").trim(),
          aircraft: String(seg?.aircraft ?? "").trim(),
          flightDuration: String(seg?.flightDuration ?? "").trim(),
        }))
      : [
          {
            routeFrom: "",
            routeTo: "",
            flightDate: "",
            departureTime: "",
            arrivalDate: "",
            arrivalTime: "",
            airline: "",
            flightNumber: "",
            cabinClass: "",
            aircraft: "",
            flightDuration: "",
          },
        ];

  const first = normalizedSegments[0];
  const last = normalizedSegments[normalizedSegments.length - 1];

  return {
    ...data,
    passportNumber: String(data.passportNumber ?? "").trim(),
    surname: String(data.surname ?? "").trim(),
    givenName: String(data.givenName ?? "").trim(),
    contactNumber: String(data.contactNumber ?? "").trim(),
    emailAddress: String(data.emailAddress ?? "").trim(),
    fromAirport: String(data.fromAirport ?? "").trim(),
    fromCode: String(data.fromCode ?? first.routeFrom ?? "").trim(),
    fromCountry: String(data.fromCountry ?? "").trim(),
    toAirport: String(data.toAirport ?? "").trim(),
    toCode: String(data.toCode ?? last.routeTo ?? "").trim(),
    toCountry: String(data.toCountry ?? "").trim(),
    departureAirport: String(data.departureAirport ?? "").trim(),
    arrivalAirport: String(data.arrivalAirport ?? "").trim(),
    departureDate: String(data.departureDate ?? first.flightDate ?? "").trim(),
    arrivalDate: String(data.arrivalDate ?? last.arrivalDate ?? "").trim(),
    departureTime: String(data.departureTime ?? first.departureTime ?? "").trim(),
    arrivalTime: String(data.arrivalTime ?? last.arrivalTime ?? "").trim(),
    departureDay: String(data.departureDay ?? "").trim(),
    arrivalDay: String(data.arrivalDay ?? "").trim(),
    stops: Number(data.stops ?? 0),
    connectingAirports: Array.isArray(data.connectingAirports) ? data.connectingAirports : [],
    adults: Number(data.adults ?? 1),
    children: Number(data.children ?? 0),
    infants: Number(data.infants ?? 0),
    allowedBags: Number(data.allowedBags ?? 0),
    bagDetails: Array.isArray(data.bagDetails) ? data.bagDetails : [],
    flightSegments: normalizedSegments,
    layoverAirport: String(data.layoverAirport ?? "").trim(),
    layoverTime: String(data.layoverTime ?? "").trim(),
    amount: Number(data.amount ?? 0),
    currency: String(data.currency ?? "USD").trim() || "USD",
    bookingStatus: data.bookingStatus || "Booked",
  };
}
