# Tracking API (for your website)

Admin dashboard se ticket create karo → har booking ko **Tracking ID** milti hai (`TRK-XXXXXX`).

Apni website par user ye ID dale → is API se record lo → dikhao.

**Login ki zaroorat nahi.**

---

## Base URL

Development:

```text
http://localhost:3000
```

Production: jahan ye admin server deploy hai (e.g. `https://api.yourdomain.com`)

---

## 1) Track by ID (GET)

```http
GET /api/track/{trackingId}
```

Example:

```http
GET http://localhost:3000/api/track/TRK-ABC123
```

### Success `200`

```json
{
  "success": true,
  "trackingId": "TRK-ABC123",
  "bookingReference": "AERO-Z6628282",
  "bookingStatus": "Confirmed",
  "passenger": {
    "surname": "Khan",
    "givenName": "Ali",
    "displayName": "Ali Khan"
  },
  "route": {
    "fromCode": "KHI",
    "toCode": "DXB",
    "fromAirport": "Karachi",
    "toAirport": "Dubai",
    "label": "KHI → DXB"
  },
  "schedule": {
    "departureDate": "2026-06-01",
    "arrivalDate": "2026-06-01",
    "departureTime": "14:30",
    "arrivalTime": "18:00",
    "stops": 0
  },
  "flightSegments": [
    {
      "routeFrom": "KHI",
      "routeTo": "DXB",
      "airline": "Emirates",
      "flightNumber": "EK601",
      "flightDate": "2026-06-01",
      "departureTime": "14:30",
      "arrivalTime": "18:00",
      "cabinClass": "Economy"
    }
  ]
}
```

### Not found `404`

```json
{
  "success": false,
  "message": "Tracking ID \"TRK-XXX\" not found."
}
```

---

## 2) Track by ID (POST)

```http
POST /api/track/lookup
Content-Type: application/json

{
  "trackingId": "TRK-ABC123"
}
```

Same response as GET.

---

## Your website — example code

```javascript
const API_BASE = "http://localhost:3000"; // apna live URL

async function loadTracking(trackingId) {
  const res = await fetch(
    `${API_BASE}/api/track/${encodeURIComponent(trackingId.trim())}`
  );
  const data = await res.json();
  if (!data.success) throw new Error(data.message);
  return data;
}

// Usage:
// const record = await loadTracking("TRK-ABC123");
// record.bookingStatus, record.route.label, record.flightSegments, ...
```

CORS: browser se call allowed hai (admin server `origin: true`).

---

## Admin side

1. **New Ticket** → save  
2. Table mein **Tracking ID** column (e.g. `TRK-ABC123`)  
3. Yehi ID apni website ki tracking form mein use karo  

Status admin se change karo → dubara API call par naya `bookingStatus` aayega.
