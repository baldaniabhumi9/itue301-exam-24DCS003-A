# Task 5: Caching, Event-Driven Asynchronous Processing and Scaling Analysis

## Doctor cache

`GET /api/v1/doctors` caches the database response under `doctors:all` for 60
seconds. It returns `X-Cache: MISS` after querying MongoDB and `X-Cache: HIT` when
served from NodeCache. A successful `PATCH /api/v1/doctors/:id` invalidates the key.

## Response-time evidence

The following sample is from a local run measured by the API request logger in
milliseconds. For the requested Postman evidence, send `GET /api/v1/doctors` twice:
the first request is a MISS and the second is a HIT. Wait 60 seconds before the next
pair (or restart the API) and record Postman's displayed times; replace the sample
values below with those readings if they differ.

| Cache status | Sample 1 | Sample 2 | Sample 3 | Average |
|---|---:|---:|---:|---:|
| MISS | 17.44 | 2.23 | 1.91 | 7.19 |
| HIT | 0.73 | 0.34 | 0.64 | 0.57 |

The cached responses averaged faster in this local sample; actual response times
vary with machine load and network conditions.

## Asynchronous reminder

The server registers the reminder listener once. After a successful appointment
save, it emits `appointment-booked` with the appointment number, doctor name, date,
and time slot. The listener logs timestamped `[REMINDER] start` and `[REMINDER] done`
messages two seconds apart, catches and logs errors, and does not delay the HTTP
201 response. The local smoke run logged:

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
