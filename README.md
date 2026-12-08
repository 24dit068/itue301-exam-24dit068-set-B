# MediSlot Clinic Appointment Booking System

Implementation for ITUE301 Set B, roll number 24DIT068.

## Run

```bash
cd backend
npm install
npm run seed
npm start
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Backend: `http://localhost:5000`  
Frontend: `http://localhost:5173`

## Seed Credentials

- Doctor: `doctor@medislot.com`
- Password: `Doctor@123`

## API

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/doctors`
- `POST /api/v1/appointments`
- `GET /api/v1/appointments/my`
- `PATCH /api/v1/appointments/:id/status`
- `PATCH /api/v1/appointments/:id/cancel`

## Richardson Maturity Model

This API is Level 2 REST: it uses resource-oriented endpoints and standard HTTP methods and status codes. The implementation uses `POST` for creation, `GET` for retrieval, `PATCH` for state changes, authenticated resources, and appropriate statuses such as `201`, `409`, `401`, `403`, `404`, and `400`. It does not implement Level 3 hypermedia controls, so it does not reach Level 3.

## Cache Verification

`GET /api/v1/doctors` uses a 60-second NodeCache entry. Its first request returns `X-Cache: MISS`; subsequent requests while the entry is valid return `X-Cache: HIT`.

Record exactly three MISS timings and exactly three HIT timings from Postman or browser DevTools, then add the averages and interpretation here as required evidence.

## Stateless Scaling

The backend does not keep user session state in memory; JWT authentication is stateless. Multiple backend instances can share the MongoDB database and verify the same signed token. NodeCache is process-local, so cache entries should be replicated or use a shared cache in a multi-instance deployment.
