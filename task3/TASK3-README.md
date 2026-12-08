# Task 3: Express REST API, Middleware Pipeline and JWT Authentication

## Run locally

Start MongoDB, then configure and run the API:

```sh
cd task3/backend
cp .env.example .env
# Set a private, long random JWT_SECRET in .env
npm install
npm run dev
```

The API listens on port 5050 by default. To add demo booking providers to an empty
doctors collection, run `npm run seed:doctors`. Doctor login accounts are provisioned
separately with the private `DOCTOR_*` environment values and `npm run provision:doctor`.
Public registration always creates a patient account.

## Routes

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public; always creates a patient |
| POST | `/api/v1/auth/login` | Public; returns user and one-hour JWT |
| GET | `/api/v1/doctors` | Public |
| PATCH | `/api/v1/doctors/:id` | Doctor |
| POST | `/api/v1/appointments` | Patient |
| GET | `/api/v1/appointments/my` | Patient |
| PATCH | `/api/v1/appointments/:id/cancel` | Owning patient |
| PATCH | `/api/v1/appointments/:id/status` | Doctor |

Protected requests use `Authorization: Bearer <token>`. Appointment input is
validated before database access; conflicting active slots return 409. Responses
never include password hashes. Unknown routes and unhandled errors return structured
JSON without stack traces.

## Middleware and validation

- `requestLogger` records method, path, final status, and response time.
- `authGuard` verifies Bearer JWTs and attaches the authenticated identity and role.
- `authorize` restricts routes to the permitted roles.
- `validateAppointment` checks ObjectId, date, time slot, and visit type before database calls.
- The 404 handler and global error handler are registered last.

Run the backend tests with:

```sh
npm test
```

## Richardson Maturity Model

Level 2: resources have URI paths and use HTTP methods with meaningful status codes.
Level 3 is not reached because responses do not provide hypermedia links or actions (HATEOAS).
