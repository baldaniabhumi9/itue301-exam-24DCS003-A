# MediSlot

MediSlot is a React appointment-booking frontend backed by an Express REST API
and MongoDB.

The Mongoose models use the exact collection names `User`, `Doctor`, and
`Appointment`.

## Project structure

```text
frontend/    React + Vite application
backend/     Express API, Mongoose models, middleware, and tests
.env.example Example backend and frontend environment values
```

## Run locally

Requirements: Node.js, npm, and MongoDB.

Configure the backend and install its dependencies:

```sh
cp .env.example backend/.env
cd backend
npm install
npm run migrate:appointments
npm run seed:doctors
npm run dev
```

In another terminal, configure and start the frontend:

```sh
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The API listens on port `5050` by default.
Replace the example `JWT_SECRET` with a private, long random value. To verify
the app, run `npm test` in `backend` and `npm run build` in `frontend`.
To create a doctor login, set the `DOCTOR_*` values in `backend/.env`, then run
`npm run provision:doctor` from `backend`.

## API maturity

Richardson Maturity Model: **Level 2** — resources use URI paths, HTTP methods,
and meaningful status codes.
Level 3 is not reached because responses do not provide hypermedia links or
actions (HATEOAS).

## Lazy-loading performance

Production build sizes are emitted minified JavaScript assets:

| Build | Main JS bundle | DoctorPanel JS chunk |
|---|---:|---:|
| Before lazy loading | 281.17 kB (87.86 kB gzip) | Included in main bundle |
| After lazy loading | 280.16 kB (88.20 kB gzip) | 3.12 kB (1.22 kB gzip) |

The main entry is 1.01 kB smaller after lazy loading. `DoctorPanel` is a separate
chunk and is requested when the `/doctor` route is opened. Doctors can review
their own booked visits and advance each appointment through check-in,
consultation, and completion.

Bookings calculate the visit fee from the doctor's consultation fee: in-person
visits use the full fee and video visits use 80%, rounded to the nearest rupee.
The eight allowed appointment slots are `09:00` through `12:30` in 30-minute
increments. A unique partial MongoDB index prevents two active appointments
from occupying the same doctor, date, and time, including concurrent requests.

## Cache response-time evidence

These are local request-logger samples in milliseconds, not Postman readings.
Replace them with the three MISS and three HIT timings measured in Postman.

| Cache status | Sample 1 | Sample 2 | Sample 3 | Average |
|---|---:|---:|---:|---:|
| MISS | 17.44 | 2.23 | 1.91 | 7.19 |
| HIT | 0.73 | 0.34 | 0.64 | 0.57 |

Cached responses averaged faster in this local sample; actual timings vary with
machine load and network conditions. `GET /api/v1/doctors` uses a 60-second
in-memory cache and returns `X-Cache: MISS` or `X-Cache: HIT`. Updating a
doctor's availability invalidates the cached list.

## Asynchronous reminder evidence

The appointment response was logged before the simulated reminder finished:

```text
[REMINDER] start 2026-12-08T09:53:59.706Z appointmentNo=MS1796723639699886497 doctor=Dr. Avery Demo date=2026-12-10 timeSlot=09:00
[POST] [/api/v1/appointments] [201] [8.33 ms]
[REMINDER] done 2026-12-08T09:54:01.706Z appointmentNo=MS1796723639699886497
```

## Scaling analysis

With three instances, each `node-cache` is separate, so invalidating one does not clear the others; use shared Redis with coordinated invalidation.
An in-process EventEmitter reaches only its own instance and loses work on restart; use a durable message broker and retryable workers.
Two instances can both pass the slot-clash read before either writes; the shared MongoDB unique partial slot index rejects the losing insert with 409.
Keep API instances stateless by sharing cache, queue, and booking state through Redis, a durable broker, and MongoDB so any instance can handle each request.
