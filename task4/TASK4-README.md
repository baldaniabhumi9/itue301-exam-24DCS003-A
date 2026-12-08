# Task 4: MongoDB + Mongoose Schema Design, Validation and Business Rules

## Run locally

Start MongoDB, then from `backend/`:

```sh
cp -n .env.example .env
npm install
npm run migrate:task4:appointments
npm run seed:doctors
npm run dev
```

Set `MONGO_URI` in `.env` to the database to use and `JWT_SECRET` to a private,
long random value. The migration renames Task 3 appointment references from
`patient`/`doctor` to `patientId`/`doctorId`, removes the obsolete slot index, and
creates the Task 4 indexes. It is safe to rerun.

## Schema and rules

All three schemas use `{ timestamps: true }`.

- `User`: required name, unique required lowercase email, required password with
  `select: false`, optional 10-digit phone, and `patient | doctor | admin` role.
- `Doctor`: required name and specialization, consultation fee from 100 to 5000,
  and `isAvailable` defaulting to true.
- `Appointment`: unique required `appointmentNo`, required User/Doctor references,
  date, one of eight time slots, visit type defaulting to `in-person`, nonnegative
  fee, and status defaulting to `booked`.
- Appointment indexes: `{ doctorId: 1, date: 1, timeSlot: 1 }` and
  `{ patientId: 1, date: -1 }`.

Appointment dates are stored at UTC midnight. The API rejects missing or unavailable
doctors with 400, non-cancelled slot conflicts with 409, and computes the fee on the
server (video visits cost 80% of the provider fee). A cancelled slot can be booked
again. Cancellation is allowed only from `booked`. Doctor status requests must
provide exactly the next status in `booked → checked-in → in-consultation → completed`;
backward, skipped, and terminal transitions return 400.

## Safe database errors

Mongoose validation errors return HTTP 400 with a list of field messages, duplicate
keys return 409, and invalid ObjectIds return 400. For example:

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": ["phone: Phone number must contain exactly 10 digits."]
}
```

Run the unit tests with `npm test`. The API was also smoke-tested over HTTP for
provider availability, slot conflicts and rebooking, server-calculated fees, UTC
date normalization, patient ownership, populated appointment lists, and ordered
status transitions.
