# MediSlot Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks — Set B — Student ID 24DIT068.

Repository: https://github.com/24dit068/itue301-exam-24dit068-set-B

## Requirements

- Node.js and npm
- MongoDB Community Server running locally, or a MongoDB Atlas URI

## Local setup

The backend uses Node.js, Express, MongoDB via Mongoose, and NodeCache (60-second doctor-list TTL). The frontend uses React and Vite, with the Doctor Panel loaded on demand.

From the repository root in PowerShell, create local environment files from the examples if needed:

```powershell
if (!(Test-Path .\backend\.env)) { Copy-Item .\backend\.env.example .\backend\.env }
if (!(Test-Path .\frontend\.env)) { Copy-Item .\frontend\.env.example .\frontend\.env }
```

Set `MONGO_URI` in `backend/.env` to your MongoDB connection string (for local MongoDB, `mongodb://127.0.0.1:27017/medislot`). Set `VITE_API_URL=http://localhost:5000/api/v1` in `frontend/.env`. Keep real `.env` files local; Git ignores them.

### Terminal 1 — backend

```powershell
Set-Location .\backend
npm install
npm run seed
npm start
```

`npm start` runs `node server.js`; either command starts the API at `http://localhost:5000`.

Seeded doctor login: `doctor@medislot.com` / `Doctor@123`.

### Terminal 2 — frontend

```powershell
Set-Location .\frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Create a production build with `npm run build` from `frontend/`.

## API routes

| Method | Route | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public; always creates a patient |
| POST | `/api/v1/auth/login` | Public |
| GET | `/api/v1/doctors` | Public; 60-second cache |
| PATCH | `/api/v1/doctors/:id` | Doctor/admin |
| POST | `/api/v1/appointments` | Authenticated |
| GET | `/api/v1/appointments/my` | Authenticated |
| PATCH | `/api/v1/appointments/:id/status` | Doctor/admin; forward-only |
| PATCH | `/api/v1/appointments/:id/cancel` | Owning patient; booked appointments only |

Appointments use these time slots: `09:00`, `09:30`, `10:00`, `10:30`, `11:00`, `11:30`, `12:00`, and `12:30`. In-person appointments use the doctor's consultation fee; video appointments cost 80% of that fee, rounded to the nearest rupee. A unique active doctor/date/slot index prevents double booking while allowing a cancelled slot to be booked again.

## Richardson Maturity Model

- **Level 2:** resources use standard HTTP methods and meaningful status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`).
- **Not Level 3:** responses do not include hypermedia links guiding clients to related actions.

## Lazy-loading bundle comparison

These are the measured Vite build outputs. The hashed filenames may change after rebuilding.

| Bundle measurement | Before lazy loading | After lazy loading |
|---|---:|---:|
| Main JS asset | Not measured | `dist/assets/index-DdO0F18d.js` — 275.53 kB (87.44 kB gzip) |
| DoctorPanel chunk | Not measured separately | `dist/assets/DoctorPanel-DOfQYNtS.js` — 1.48 kB (0.75 kB gzip) |

Run `npm run build` inside `frontend/` to reproduce the build. In browser Developer Tools → **Network**, select **Slow 3G**, load `/`, and confirm `DoctorPanel-*.js` is requested only when navigating to `/doctor`.

## Doctor-list cache timings

`GET http://localhost:5000/api/v1/doctors` returns `X-Cache: MISS` after the cache is empty/expired and `X-Cache: HIT` while cached. The samples below were captured from this repository's backend at `http://localhost:5100` over a persistent local HTTP connection; each MISS was triggered by a same-value doctor `PATCH` (which invalidates the cache). In normal use, the entry expires after 60 seconds. Timings vary by machine.

| Request | `X-Cache` | Response time (ms) |
|---|---|---:|
| MISS 1 | MISS | 1.87 |
| MISS 2 | MISS | 1.45 |
| MISS 3 | MISS | 1.60 |
| **MISS average** |  | **1.64** |
| HIT 1 | HIT | 1.15 |
| HIT 2 | HIT | 0.53 |
| HIT 3 | HIT | 0.47 |
| **HIT average** |  | **0.72** |

Average formula: `(time 1 + time 2 + time 3) / 3`. These samples show the cached requests were faster on this local run.

## Three-instance scaling analysis

- Run three stateless API instances behind a load balancer against the same MongoDB database.
- JWT authentication lets any instance validate requests without sticky sessions.
- NodeCache is process-local, so each instance has separate cached values and may return different results.
- Use shared Redis (or accept per-instance staleness) and a durable shared queue for reminder work at scale.

## Evidence checklist

- [ ] `npm run build` output and the separate lazy-loaded DoctorPanel chunk.
- [ ] My Appointments screenshot showing status badges and both filters.
- [ ] Postman screenshots for booking (`201`) and double-booking conflict (`409`).
- [ ] MongoDB Compass screenshot of a saved Appointment document.
- [ ] Three MISS/HIT timing samples, averages, and cache headers.
- [ ] Server log showing the appointment `201` before `[REMINDER] done`.
