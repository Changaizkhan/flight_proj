# ✈️ Airline Ticket Booking Admin Dashboard & Backend

A full-stack, production-ready, highly secure **Airline Ticket Booking Administrative Control Center**. This backend leverages Node.js, Express, and MongoDB (Mongoose) combined with an optimized React front-end to deliver real-time flight tracking, security logging, and document generation (Invoice and Waybill PDFs).

---

## 🏗️ System Architecture & Features

This system utilizes a clean **MVC-Repository Architecture** designed for speed, resilience, and maximum portability:

1. **Authentication Gate**: Stateless session management via signed JSON Web Tokens (JWT) using industry-standard `bcryptjs` hashing. Supports administrative logouts.
2. **MongoDB storage**: All data is stored in MongoDB via `MONGODB_URI` in `.env`. See **[MONGODB_SETUP.md](./MONGODB_SETUP.md)** for Atlas setup steps.
3. **Flight Sector Track Routing**: Automated Tracking ID (`TRK-XXXXXX`) and Booking Reference (`AERO-YXXXXXXX`) generation. Public tracking router enables anyone to inspect flight timelines case-insensitively without login.
4. **Thermal Documents Engine**: Native streaming generator leverages `pdfkit` to draw and download professional A4 billing invoices and airport waybill documents. Plus, instant CSV spreadsheets aggregates.
5. **Security Auditing Timeline**: Tracks administrative operations, logins, status updates, exports, and document creations on a live scrolling log on the admin console pages.

---

## 🛠️ Quick Start & Local Setup

### 1. Prerequisites
- **Node.js**: `v18+` or `v20+`
- **NPM** or **Yarn**
- **MongoDB Atlas** (required — set `MONGODB_URI` in `.env`)

### 2. Set Up Environment Keys
In `.env`, add **only** your MongoDB URL (see [MONGODB_SETUP.md](./MONGODB_SETUP.md)):

```env
MONGODB_URI="mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/airline-dashboard?retryWrites=true&w=majority"
```

Test: `npm run db:test` — then `npm run dev` (default port **3000**)

### 3. Installation
Install core dependencies:
```bash
npm install
```

### 4. Running the App
Start the full-stack development environment:
```bash
npm run dev
```
The client dashboard and the proxy router Express backend launch concurrently on:
🔗 **http://localhost:3000**

- To sign in to the Admin Dashboard, use the default credentials:
  - **Username**: `admin`
  - **Password**: `admin123`

---

## 📥 REST API Documentation (OpenAPI / Swagger Spec)

All administrative endpoints require a valid header signature: `Authorization: Bearer <TOKEN>` or `admin_token` cookie.

### 1. Authentication Endpoints

#### `POST /api/auth/login`
*Access: Public*
Accepts credentials and issues an 8-hour session token with corresponding HttpOnly cookies.
- **Request Body**:
  ```json
  {
    "username": "admin",
    "password": "admin123"
  }
  ```
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "message": "Access Granted. Welcome back to Flight Booking Control Tower.",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "admin": {
      "id": "fallback-admin-id",
      "username": "admin",
      "email": "admin@airline-booking.com",
      "name": "System Administrator",
      "role": "superadmin"
    }
  }
  ```

#### `POST /api/auth/logout`
*Access: Managed Admin*
Clears the cookie and audits the logout event to the operations timeline.

---

### 2. Booking Management Endpoints

#### `GET /api/bookings`
*Access: Managed Admin*
Retrieve paginated, searched, sorted, and filtered lists of active tickets.
- **Parameters**:
  - `page`: *Number (default: 1)*
  - `limit`: *Number (default: 10)*
  - `search`: *String (matches surname, givenName, passport, trackingId, bookingReference)*
  - `status`: *String (Booked, Confirmed, Pending, Cancelled, Completed, All)*
  - `sortBy`: *String (createdAt, amount, surname)*
  - `sortOrder`: *String (asc, desc)*

#### `POST /api/bookings`
*Access: Managed Admin*
Instantiates a ticket. Auto-converts numbers toWords and appends Tracking codes.
- **Request Body (Postman Sample Payload)**:
  ```json
  {
    "passportNumber": "A382103E9",
    "surname": "Lindbergh",
    "givenName": "Charles",
    "contactNumber": "+1(212)555-0155",
    "emailAddress": "charles.lind@aviation.org",
    "fromAirport": "John F. Kennedy International Airport",
    "fromCode": "JFK",
    "fromCountry": "United States",
    "toAirport": "Paris Charles de Gaulle Airport",
    "toCode": "CDG",
    "toCountry": "France",
    "departureAirport": "JFK Airport Terminal 4",
    "arrivalAirport": "Charles de Gaulle Terminal 2",
    "departureDate": "2026-08-14",
    "arrivalDate": "2026-08-15",
    "departureTime": "19:00",
    "arrivalTime": "08:15",
    "departureDay": "Friday",
    "arrivalDay": "Saturday",
    "stops": 0,
    "connectingAirports": [],
    "allowedBags": 1,
    "bagDetails": [
      { "type": "Aviation Handbag", "weight": 10 }
    ],
    "flightSegments": [
      {
        "routeFrom": "JFK",
        "routeTo": "CDG",
        "flightDate": "2026-08-14",
        "departureTime": "19:00",
        "arrivalDate": "2026-08-15",
        "arrivalTime": "08:15",
        "airline": "Air France",
        "flightNumber": "AF007",
        "cabinClass": "Business",
        "aircraft": "Airbus A350-900",
        "flightDuration": "7h 15m"
      }
    ],
    "amount": 1820.00,
    "currency": "USD"
  }
  ```

#### `GET /api/bookings/:id`
*Access: Managed Admin*
Return detailed object parameters for a single ticket reference.

#### `PUT /api/bookings/:id`
*Access: Managed Admin*
Modify booking items and passenger files.

#### `DELETE /api/bookings/:id`
*Access: Managed Admin*
Soft-deletes a record from the database. Sets `isDeleted: true` for audit preservation.

#### `PATCH /api/bookings/:id/status`
*Access: Managed Admin*
Move flight status state codes. Accepts: `Booked` | `Confirmed` | `Pending` | `Cancelled` | `Completed`.
- **Request Body**: `{ "bookingStatus": "Confirmed" }`

---

### 3. Public Flight Tracking Router

#### `GET /api/track/:trackingId`
*Access: Public*
Inspect flight timelines case-insensitively using any tracking code index block.
- **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "trackingId": "TRK-B91K28",
    "bookingStatus": "Confirmed",
    "passenger": {
      "surname": "SHEVCHENKO",
      "givenName": "Andrii"
    },
    "tripDetails": {
      "from": "John F. Kennedy International Airport",
      "fromCode": "JFK",
      "to": "London Heathrow Airport",
      "toCode": "LHR",
      "depDate": "2026-06-15",
      "arrDate": "2026-06-16",
      "depTime": "18:30",
      "arrTime": "06:45",
      "stops": 0,
      "flightSegments": [ ... ]
    }
  }
  ```

---

### 4. Aggregates & File Printing Endpoints

#### `GET /api/dashboard/stats`
*Access: Managed Admin*
Collect numbers, total income, lists, and operation logger chronologies.

#### `GET /api/bookings/export/csv`
*Access: Managed Admin*
Streams raw comma-separated value spreadsheet data containing all ticket records.

#### `GET /api/bookings/:id/invoice`
*Access: Public/Admin (Browser URL compatible)*
Renders highly styled finance receipts inside client browser window directly.

#### `GET /api/bookings/:id/waybill`
*Access: Public/Admin (Browser URL compatible)*
Stream flight dispatch boarding manifest PDF sheet.

---

## 🚀 Production Deployment Guide (VPS Ubuntu / PM2 / NGINX)

Follow these steps to host this dashboard in a public production environment.

### Phase 1: Provision Cloud Database (MongoDB Atlas)
1. Sign in to **MongoDB Atlas** and spin up a free `M0 Sandbox Cluster` or standard replica set.
2. In the Network Security tab, allow access from the production IP (e.g., VPS IP or `0.0.0.0/0`).
3. Under Database Access, create a database user and capture the connection string:
   `mongodb+srv://admin:<password>@cluster0.abcde.mongodb.net/airline-db?retryWrites=true&w=majority`

### Phase 2: Server Provisioning (Ubuntu VPS)
Connect to your server via SSH:
```bash
ssh root@vps-ip-address
```
Update apt index and install Node.js:
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git build-essential
```

### Phase 3: Deploy Application Code
Clone your repository to `/var/www/airline-dashboard`:
```bash
sudo mkdir -p /var/www/airline-dashboard
sudo chown -R $USER:$USER /var/www/airline-dashboard
git clone <repository-url> /var/www/airline-dashboard
cd /var/www/airline-dashboard
```

Create production keys configuration file `.env`:
```bash
nano .env
```
Copy and populate `.env.example` values. Set `NODE_ENV=production`.

### Phase 4: Build assets & Run PM2 Daemon
Compile React frontend and CJS server bundles:
```bash
npm install
npm run build
```
Install and launch process manager daemon PM2:
```bash
sudo npm install -g pm2
pm2 start dist/server.cjs --name "airline-dashboard-backend"
pm2 save
pm2 startup
```
This daemons the Express node to run persistently in the background, restarting automatically during server reboots.

### Phase 5: Reverse Proxy Gateway Installation (NGINX)
Secure connections by funneling port 80/443 traffic to port 3000:
```bash
sudo apt install nginx -y
sudo systemctl start nginx
sudo systemctl enable nginx
sudo nano /etc/nginx/sites-available/airline-dashboard
```

Paste the following configurations:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site link and test configuration:
```bash
sudo ln -s /etc/nginx/sites-available/airline-dashboard /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl restart nginx
```

### Phase 6: Enable HTTPS Security (Let's Encrypt TLS)
Secure document streams and sessions cookies via Certbot:
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```
Follow prompts to complete certificate installation. Traffic will automatically redirect to TLS secured channels.

---

## 🔐 System Protections Checklist
- **Password Protection**: Hashed using `bcryptjs` with salt rounds coefficient of `10`.
- **Stateless Validation**: High-performance JWT signatures verifying admin context.
- **Payload Security**: JSON limits configured; XSS sanitizations done; `helmet` protects frames against malicious injection.
- **SQL / Mongo Injection Shield**: `mongoose` strict queries configured.
- **Soft Delete Pattern**: Prevent accidental loss of operational ticket logs by setting `isDeleted = true`.
- **Strict Rate Limits**: Binds request thresholds to prevent brute force or denial-of-service routes.
