# MongoDB setup (FLYAWAYS Admin)

All app data (users, bookings, activity logs) is stored in **MongoDB only**. Optional `server/data/users.json` may exist for one-time migration only; bookings and logs are not kept on disk.

## 1. Create Atlas cluster

1. Go to [https://cloud.mongodb.com](https://cloud.mongodb.com) and sign in.
2. **Create** → **Deployment** → **M0 Free** cluster.
3. Wait until the cluster status is **Active**.

## 2. Database user

1. **Database Access** → **Add New Database User**.
2. Authentication: **Password**.
3. Username + password (save the password).
4. Role: **Atlas admin** or **Read and write to any database** (for dev).

## 3. Network access

1. **Network Access** → **Add IP Address**.
2. For development: **Allow Access from Anywhere** (`0.0.0.0/0`).
3. For production: add only your server IP.

## 4. Copy connection string

1. **Database** → **Connect** → **Drivers** → **Node.js**.
2. Copy the string. It looks like:

```text
mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
```

3. Replace `<password>` with your real password.
4. Add the database name before `?` if missing:

```text
mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/airline-dashboard?retryWrites=true&w=majority
```

## 5. Add to `.env`

Open `.env` in the project root. **Only one line** — paste your connection string:

```env
MONGODB_URI="mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/airline-dashboard?retryWrites=true&w=majority"
```

Password with special characters (`@`, `#`, etc.) can stay as-is inside the URI.

## 6. Test and run

```bash
npm run db:test
npm run dev
```

- **db:test** — checks connection only.
- **dev** — starts API + dashboard; server exits if MongoDB is not connected.

Default login after first connect (auto-seeded once): **admin** / **admin123**

## Health check

With the server running:

```text
GET http://localhost:3001/api/health
```

Response includes `"database": "mongodb"` when connected.

## Troubleshooting

| Problem | Fix |
|--------|-----|
| `MONGODB_URI is not set` | Add `MONGODB_URI=...` to `.env` |
| `bad auth` | Wrong username/password in URI |
| `IP not whitelisted` | Add your IP (or `0.0.0.0/0`) in Atlas Network Access |
| SSL / timeout | Check cluster is Active; try `npm run db:test` |
