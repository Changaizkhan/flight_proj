# FLYAWAYS — Full Project Context for Deployment

> **Purpose:** Copy this entire document and paste it into ChatGPT (or any AI) so it understands the project and can help deploy it to production (VPS, Render, Railway, etc.).

---

## 1. What Is This Project?

**FLYAWAYS Air Ticket Company** — A full-stack **Airline Ticket Booking Admin Dashboard** with a public flight tracking API.

| Layer | Technology |
|-------|------------|
| Frontend | React 19 + Vite 6 + Tailwind CSS 4 |
| Backend | Node.js + Express 4 |
| Database | MongoDB Atlas (Mongoose) — **REQUIRED** |
| Auth | JWT (8h expiry) + HttpOnly cookie `admin_token` |
| Email (optional) | SendGrid — sends email on booking status change |

**Important:** This is a **monorepo** — frontend and backend live in the **same folder**. There is NO separate frontend repo. One `npm run build` + one server process serves everything in production.

---

## 2. Project Folder Structure

```
/
├── server.js                 # Main entry point (dev + prod bootstrap)
├── index.html                # Vite HTML shell
├── package.json
├── vite.config.js
├── .env                      # Secrets (NOT in git — create on server)
├── .env.example              # Template for env vars
│
├── src/                      # React frontend
│   ├── main.jsx
│   ├── App.jsx               # Main dashboard UI + login
│   ├── index.css
│   ├── components/
│   │   ├── CreateBookingModal.jsx
│   │   ├── StatsCards.jsx
│   │   ├── AlertModal.jsx
│   │   ├── ConfirmModal.jsx
│   │   └── SuggestInput.jsx
│   └── utils/
│
├── server/                   # Express backend (MVC)
│   ├── config/
│   │   ├── db.js             # MongoDB connect + admin seed
│   │   └── mongoUri.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   └── dashboardController.js
│   ├── middleware/
│   │   ├── auth.js           # JWT requireAdmin guard
│   │   └── error.js
│   ├── models/
│   │   ├── user.js
│   │   ├── booking.js
│   │   └── activityLog.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── trackRoutes.js
│   │   └── dashboardRoutes.js
│   ├── services/
│   │   ├── emailService.js   # SendGrid
│   │   └── dbFallback.js
│   └── utils/
│
├── scripts/
│   └── test-mongo.mjs        # Test DB connection
│
├── dist/                     # Production build output (generated)
│   ├── index.html            # Built React app
│   ├── assets/               # JS/CSS bundles
│   └── server.cjs            # Bundled Express server
│
├── MONGODB_SETUP.md
├── SENDGRID_SETUP.md
├── TRACKING_API.md
└── README.md
```

---

## 3. How Dev vs Production Works

### Development (`npm run dev`)
- Runs: `node server.js`
- **Single port: 3000**
- Express handles `/api/*` routes
- Vite runs **inside Express as middleware** (NOT on port 5173)
- Browser URL: `http://localhost:3000`
- MongoDB must be connected or server **exits with error**

### Production (`npm run build` then `npm start`)
- `npm run build` does TWO things:
  1. `vite build` → compiles React into `dist/` (index.html + assets)
  2. `esbuild server.js` → bundles server into `dist/server.cjs`
- `npm start` runs: `node dist/server.cjs`
- When `NODE_ENV=production`:
  - Vite middleware is **disabled**
  - Express serves static files from `dist/`
  - SPA fallback: all non-API routes return `dist/index.html`
- Server listens on `0.0.0.0` (safe for Docker/VPS/containers)
- Default port: **3000** (override with `PORT` env var)

### Alternative dev modes (rarely used)
| Script | What it does |
|--------|--------------|
| `npm run dev:api` | Backend only on port 3000 |
| `npm run dev:web` | Frontend only on port 5173 (proxies `/api` → 3000) |
| `npm run dev:all` | Both separately in background |

---

## 4. Environment Variables

Create `.env` in project root on the server:

```env
# REQUIRED
MONGODB_URI="mongodb+srv://USER:PASSWORD@cluster.xxxxx.mongodb.net/airline-dashboard?retryWrites=true&w=majority"

# REQUIRED for production security (change from default!)
JWT_SECRET="your-long-random-secret-key-here"

# REQUIRED for production mode
NODE_ENV=production

# OPTIONAL — server port (default 3000)
PORT=3000

# OPTIONAL — SendGrid emails on status change
SENDGRID_API_KEY=SG.xxxxx
SENDGRID_FROM_EMAIL=verified@yourdomain.com
SENDGRID_FROM_NAME=FLYAWAYS
```

**Notes:**
- `.env` is gitignored — must be created manually on each server
- Without `MONGODB_URI`, server refuses to start
- `JWT_SECRET` defaults to `"super-secret-admin-token-signing-key"` if not set — **MUST change in production**
- In production, auth cookie `admin_token` is set with `secure: true` (requires HTTPS)
- SendGrid is optional; app works without it

---

## 5. MongoDB Setup (Required)

1. Create free cluster on [MongoDB Atlas](https://cloud.mongodb.com)
2. Create database user (username + password)
3. Network Access: add server IP (or `0.0.0.0/0` for dev)
4. Copy connection string, add database name: `airline-dashboard`
5. Put in `.env` as `MONGODB_URI`
6. Test: `npm run db:test`

**On first connect**, server auto-seeds admin user in MongoDB.

### Default Admin Login (seeded automatically)
| Field | Value |
|-------|-------|
| Email | `flywayys197@gmail.com` |
| Password | `Flamingo78123` |
| Username | `flyways` |
| Role | `superadmin` |

**Login uses EMAIL, not username.** Frontend login form asks for email + password.

---

## 6. API Endpoints

Base URL: `http://HOST:PORT` (e.g. `https://yourdomain.com`)

### Public (no auth)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/health` | Health check + DB status |
| POST | `/api/auth/login` | Admin login `{ email, password }` |
| GET | `/api/track/:trackingId` | Public flight tracking by TRK-XXXXXX |
| POST | `/api/track/lookup` | POST body tracking lookup |

### Protected (requires `Authorization: Bearer <token>` OR `admin_token` cookie)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/auth/me` | Current session |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/bookings` | List bookings (paginated, searchable) |
| POST | `/api/bookings` | Create booking |
| GET | `/api/bookings/:id` | Get single booking |
| PUT | `/api/bookings/:id` | Update booking |
| DELETE | `/api/bookings/:id` | Soft delete |
| PATCH | `/api/bookings/:id/status` | Change status |
| GET | `/api/bookings/export/csv` | Export CSV |
| GET | `/api/dashboard/stats` | Dashboard stats + activity log |

### Auth response format (login)
```json
{
  "success": true,
  "token": "eyJhbGci...",
  "admin": { "id": "...", "username": "flyways", "email": "...", "name": "...", "role": "superadmin" }
}
```

Frontend stores `token` in `localStorage` as `admin_token` and profile as `admin_profile`.

---

## 7. Database Collections (MongoDB)

| Collection | Purpose |
|------------|---------|
| `users` | Admin accounts |
| `bookings` | Flight tickets (soft delete via `isDeleted`) |
| `activitylogs` | Admin action audit trail |

### Booking auto-generated fields
- `bookingReference`: `AERO-YXXXXXXX`
- `trackingId`: `TRK-XXXXXX`
- `amountInWords`: auto-converted from amount

### Booking statuses
`Booked` | `Confirmed` | `Pending` | `Cancelled` | `Completed`

---

## 8. Production Deployment Steps (VPS — Ubuntu)

### Prerequisites on server
- Node.js 18+ or 20+ (recommended: v20 LTS)
- Git
- PM2 (process manager)
- NGINX (reverse proxy)
- MongoDB Atlas cluster (cloud DB)

### Step-by-step

```bash
# 1. Clone repo
git clone <REPO_URL> /var/www/flyaways
cd /var/www/flyaways

# 2. Install dependencies
npm install

# 3. Create .env (see section 4)
nano .env

# 4. Test MongoDB connection
npm run db:test

# 5. Build for production
NODE_ENV=production npm run build

# 6. Start with PM2
npm install -g pm2
pm2 start dist/server.cjs --name flyaways
pm2 save
pm2 startup
```

### NGINX reverse proxy config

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
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/flyaways /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### HTTPS (required for secure cookies in production)

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
```

---

## 9. Deploy on PaaS (Render / Railway / Fly.io)

This app is a **single Node process** — good fit for PaaS:

| Setting | Value |
|---------|-------|
| Build command | `npm install && npm run build` |
| Start command | `npm start` (runs `node dist/server.cjs`) |
| Port | Use platform's `PORT` env (app reads `process.env.PORT`) |
| Node version | 18+ or 20+ |

**Env vars to set on platform:**
- `MONGODB_URI` (required)
- `JWT_SECRET` (required)
- `NODE_ENV=production` (required)
- `SENDGRID_*` (optional)

**MongoDB Atlas:** Add platform's outbound IP to Atlas Network Access whitelist.

---

## 10. Security Features (already built-in)

- Passwords hashed with bcryptjs (salt rounds: 10)
- JWT token expiry: 8 hours
- HttpOnly cookie for session
- Helmet security headers
- Rate limiting in production:
  - `/api/track`: 120 req/min
  - `/api/*`: 1000 req/15min
- Soft delete for bookings (data preserved)
- CORS: `origin: true, credentials: true`

---

## 11. npm Scripts Reference

| Command | Description |
|---------|-------------|
| `npm install` | Install all dependencies |
| `npm run dev` | Dev mode — API + React on port 3000 |
| `npm run db:test` | Test MongoDB connection only |
| `npm run build` | Build React + bundle server → `dist/` |
| `npm start` | Run production server (`dist/server.cjs`) |
| `npm run clean` | Delete `dist/` folder |

---

## 12. Verify Deployment Checklist

After deploy, test these:

- [ ] `GET https://yourdomain.com/api/health` → `{ success: true, database: "mongodb" }`
- [ ] `https://yourdomain.com` → Login page loads (React UI)
- [ ] Login with email `flywayys197@gmail.com` + password
- [ ] Dashboard shows stats
- [ ] Create a test booking → gets `TRK-XXXXXX` tracking ID
- [ ] `GET https://yourdomain.com/api/track/TRK-XXXXXX` → public tracking works (no login)
- [ ] Status change email works (if SendGrid configured)

---

## 13. Common Issues & Fixes

| Problem | Fix |
|---------|-----|
| Server exits immediately | `MONGODB_URI` missing or wrong; check Atlas IP whitelist |
| Login works locally but not on server | Set `NODE_ENV=production` + enable HTTPS (secure cookie) |
| Blank page after deploy | Run `npm run build` first; check `dist/index.html` exists |
| 502 Bad Gateway (NGINX) | PM2 process not running; check `pm2 logs flyaways` |
| CORS errors | Frontend and API are same origin in prod — no separate CORS needed |
| Rate limit errors | Only active when `NODE_ENV=production` |

---

## 14. What Is NOT Implemented (despite README mentions)

- PDF Invoice generation (`/api/bookings/:id/invoice`) — **not in codebase**
- PDF Waybill generation (`/api/bookings/:id/waybill`) — **not in codebase**

Do not expect these endpoints to work until implemented.

---

## 15. Current Working Local Setup (verified)

```
Node: v24+
Command: npm run dev
URL: http://localhost:3000
MongoDB: Connected to Atlas cluster (airline-dashboard database)
Admin synced: flywayys197@gmail.com
```

---

## 16. Instructions for ChatGPT

You are helping deploy this **FLYAWAYS Airline Admin Dashboard**. Key facts:

1. **Single repo, single port** — NOT a separate frontend/backend deployment
2. **MongoDB Atlas is mandatory** — app won't start without it
3. **Production flow:** `npm install` → set `.env` → `npm run build` → `npm start` (or PM2)
4. **HTTPS is required** in production for auth cookies to work (`secure: true`)
5. **Set a strong `JWT_SECRET`** in production
6. Frontend calls API via relative paths (`/api/...`) — no separate API URL config needed in production
7. Public tracking API at `/api/track/:id` can be used by a separate customer-facing website

Ask the user: target platform (VPS/Render/Railway), domain name, and whether they have MongoDB Atlas ready.
