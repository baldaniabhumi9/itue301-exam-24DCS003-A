# MediSlot

The assignment is organized by task: [Task 1](./task1), [Task 2](./task2),
[Task 3](./task3), [Task 4](./task4), and [Task 5](./task5).

## Run the Task 2 frontend with the Task 5 API

Start MongoDB, then run the backend in one terminal:

```sh
cd task5/backend
cp -n .env.example .env
# Set a private JWT_SECRET in .env
npm install
npm run migrate:task4:appointments
npm run seed:doctors
npm run dev
```

In another terminal:

```sh
cd task2/frontend
cp -n .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The API listens on port 5050 by default.

## Task 5 response-time evidence

The following local sample times are in milliseconds, measured by the API request
logger. Replace them with your Postman readings if they differ.

| Cache status | Sample 1 | Sample 2 | Sample 3 | Average |
|---|---:|---:|---:|---:|
| MISS | 17.44 | 2.23 | 1.91 | 7.19 |
| HIT | 0.73 | 0.34 | 0.64 | 0.57 |

Cached responses averaged faster in this local sample; actual timings vary with
machine load and network conditions.

The appointment request returned before the simulated reminder completed:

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
