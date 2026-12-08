# MediSlot Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks — Set B — Roll number 24DIT068.

## Requirements

- Node.js and npm
- MongoDB Community Server running locally, or a MongoDB Atlas URI

## Local setup

The root, `backend/`, and `frontend/` directories each include an `.env.example`. Copy the backend and frontend examples to `.env` if their local `.env` files are missing. Keep real `.env` files local; they are ignored by Git.

For a local MongoDB server, set `MONGO_URI=mongodb://127.0.0.1:27017/medislot` in `backend/.env`. The frontend API URL should be `VITE_API_URL=http://localhost:5000/api/v1` in `frontend/.env`.

### Terminal 1 — backend

```powershell
cd backend
npm install
npm run seed
npm start
```

Alternatively, start the backend with `node server.js`. The API listens at `http://localhost:5000`.

Seeded doctor login: `doctor@medislot.com` / `Doctor@123`.

### Terminal 2 — frontend

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Vite production build can be checked with `npm run build` from `frontend/`.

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

Record a pre-lazy-loading `npm run build` result in the Before column. The After values below are from the current lazy-loaded build.

| Bundle measurement | Before lazy loading | After lazy loading |
|---|---:|---:|
| Main JS asset (raw) | ______ kB | 275.53 kB |
| Main JS asset (gzip) | ______ kB | 87.44 kB |
| DoctorPanel chunk (raw) | Loaded in main bundle | 1.48 kB |
| DoctorPanel chunk (gzip) | Loaded in main bundle | 0.75 kB |

To reproduce the After build, run `npm run build` inside `frontend/`. In the browser, open Developer Tools → **Network**, select **Slow 3G**, load `/`, and confirm `DoctorPanel-*.js` is requested only when navigating to `/doctor`.

## Doctor-list cache timings

Measure each request duration in Postman (or Developer Tools). `GET http://localhost:5000/api/v1/doctors` returns `X-Cache: MISS` after an empty/expired cache and `X-Cache: HIT` while cached. Wait at least 60 seconds between MISS measurements for the in-memory cache to expire.

| Request | `X-Cache` | Response time (ms) |
|---|---|---:|
| MISS 1 | MISS | _____ |
| MISS 2 | MISS | _____ |
| MISS 3 | MISS | _____ |
| **MISS average** |  | **_____** |
| HIT 1 | HIT | _____ |
| HIT 2 | HIT | _____ |
| HIT 3 | HIT | _____ |
| **HIT average** |  | **_____** |

Average formula: `(time 1 + time 2 + time 3) / 3`. Include the measured averages and a short comparison in the final submission evidence; do not infer timings from a single run.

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
