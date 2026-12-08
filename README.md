# MediSlot

MediSlot is a React appointment-booking frontend backed by an Express REST API
and MongoDB.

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
npm run migrate:task4:appointments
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

## API maturity

Richardson Maturity Model: **Level 2** — resources use URI paths, HTTP methods,
and meaningful status codes.
Level 3 is not reached because responses do not provide hypermedia links or
actions (HATEOAS).

## Lazy-loading performance

Production build sizes are emitted minified JavaScript assets:

| Build | Main JS bundle | DoctorPanel JS chunk |
|---|---:|---:|
| Before lazy loading | 278.53 kB (87.53 kB gzip) | Included in main bundle |
| After lazy loading | 279.73 kB (88.11 kB gzip) | 0.78 kB (0.40 kB gzip) |

The main entry grows slightly because of the lazy-loader runtime. `DoctorPanel`
is a separate chunk and is requested when the `/doctor` route is opened.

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
Two instances can both pass the slot-clash read before either writes; add a unique partial slot index or atomic reservation/transaction.
Keep API instances stateless by sharing cache, queue, and booking state through Redis, a durable broker, and MongoDB so any instance can handle each request.
