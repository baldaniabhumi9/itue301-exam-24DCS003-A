import assert from 'node:assert/strict';
import { test } from 'node:test';
import jwt from 'jsonwebtoken';
import { authGuard } from '../middleware/authGuard.js';
import { authorize } from '../middleware/authorize.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { notFound } from '../middleware/notFound.js';
import { requestLogger } from '../middleware/requestLogger.js';
import { validateAppointment } from '../middleware/validateAppointment.js';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';

function responseDouble() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('appointment validation rejects invalid ObjectIds before calling next', () => {
  const res = responseDouble();
  let continued = false;

  validateAppointment({
    body: {
      doctorId: 'not-an-object-id',
      date: '2099-01-01',
      timeSlot: '09:00',
      visitType: 'video',
    },
  }, res, () => { continued = true; });

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
  assert.equal(continued, false);
});

test('appointment validation accepts a valid future request', () => {
  const res = responseDouble();
  let continued = false;
  const futureDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

  validateAppointment({
    body: {
      doctorId: new mongoose.Types.ObjectId().toString(),
      date: futureDate,
      timeSlot: '09:30',
      visitType: 'in-person',
    },
  }, res, () => { continued = true; });

  assert.equal(continued, true);
});

test('appointment validation rejects past dates, unknown slots, and unknown visit types', () => {
  const futureDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const valid = {
    doctorId: new mongoose.Types.ObjectId().toString(),
    date: futureDate,
    timeSlot: '09:30',
    visitType: 'in-person',
  };
  const invalidCases = [
    { ...valid, date: '2000-01-01' },
    { ...valid, timeSlot: '15:00' },
    { ...valid, visitType: 'phone' },
  ];

  for (const body of invalidCases) {
    const res = responseDouble();
    let continued = false;
    validateAppointment({ body }, res, () => { continued = true; });
    assert.equal(res.statusCode, 400);
    assert.equal(continued, false);
  }
});

test('authGuard rejects a missing Bearer token', () => {
  const res = responseDouble();
  let continued = false;

  authGuard({ get: () => undefined }, res, () => { continued = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('authGuard rejects expired JWTs', () => {
  process.env.JWT_SECRET = 'test-secret-for-middleware';
  const token = jwt.sign(
    { id: 'patient-123', role: 'patient' },
    process.env.JWT_SECRET,
    { expiresIn: -1 },
  );
  const res = responseDouble();
  let continued = false;

  authGuard({ get: () => `Bearer ${token}` }, res, () => { continued = true; });

  assert.equal(res.statusCode, 401);
  assert.equal(continued, false);
});

test('authGuard attaches only the token identity and role', () => {
  process.env.JWT_SECRET = 'test-secret-for-middleware';
  const token = jwt.sign(
    { id: 'patient-123', role: 'patient', unexpected: 'discarded' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
  const req = { get: () => `Bearer ${token}` };
  const res = responseDouble();
  let continued = false;

  authGuard(req, res, () => { continued = true; });

  assert.equal(continued, true);
  assert.deepEqual(req.user, { id: 'patient-123', role: 'patient' });
});

test('unknown routes return structured 404 JSON', () => {
  const res = responseDouble();

  notFound({}, res);

  assert.equal(res.statusCode, 404);
  assert.deepEqual(res.body, { success: false, message: 'Route not found.' });
});

test('global errors return structured JSON without a stack trace', () => {
  const res = responseDouble();

  errorHandler(new Error('database connection details'), {}, res, () => {});

  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, { success: false, message: 'Internal server error.' });
  assert.equal('stack' in res.body, false);
});

test('requestLogger logs the final status after the response finishes', () => {
  let finishHandler;
  let log;
  const previousLog = console.log;
  const res = {
    statusCode: 200,
    on(event, handler) {
      if (event === 'finish') finishHandler = handler;
    },
  };

  console.log = (message) => { log = message; };
  try {
    requestLogger({ method: 'PATCH', originalUrl: '/api/v1/test?hidden=query' }, res, () => {});
    res.statusCode = 403;
    finishHandler();
  } finally {
    console.log = previousLog;
  }

  assert.match(log, /^\[PATCH\] \[\/api\/v1\/test\] \[403\] \[\d+\.\d{2} ms\]$/);
});

test('authorize rejects roles outside the allowlist', () => {
  const res = responseDouble();
  let continued = false;

  authorize('doctor')({ user: { id: 'patient-123', role: 'patient' } }, res, () => {
    continued = true;
  });

  assert.equal(res.statusCode, 403);
  assert.equal(continued, false);
});

test('Task 4 models declare timestamps, constrained fields, defaults, and appointment indexes', () => {
  for (const model of [User, Doctor, Appointment]) {
    assert.equal(model.schema.options.timestamps, true);
  }

  assert.equal(User.schema.path('password').options.select, false);
  assert.deepEqual(User.schema.path('role').enumValues, ['patient', 'doctor', 'admin']);
  assert.equal(User.schema.path('email').options.lowercase, true);
  assert.match(User.schema.path('phone').options.match[0].source, /^\^\\d\{10\}\$$/);
  assert.equal(Doctor.schema.path('consultationFee').options.min, 100);
  assert.equal(Doctor.schema.path('consultationFee').options.max, 5000);
  assert.equal(Appointment.schema.path('patientId').options.ref, 'User');
  assert.equal(Appointment.schema.path('doctorId').options.ref, 'Doctor');
  assert.equal(Appointment.schema.path('visitType').defaultValue, 'in-person');
  assert.equal(Appointment.schema.path('status').defaultValue, 'booked');

  const indexes = Appointment.schema.indexes().map(([fields]) => fields);
  assert.ok(indexes.some((fields) => JSON.stringify(fields) === JSON.stringify({ doctorId: 1, date: 1, timeSlot: 1 })));
  assert.ok(indexes.some((fields) => JSON.stringify(fields) === JSON.stringify({ patientId: 1, date: -1 })));
});

test('Task 4 model validation rejects an invalid phone and an out-of-range doctor fee', async () => {
  const user = new User({
    name: 'Test Patient',
    email: 'patient@example.test',
    password: 'hashed-password',
    phone: '12345',
  });
  await assert.rejects(user.validate(), (error) => error.name === 'ValidationError' && Boolean(error.errors.phone));

  const doctor = new Doctor({
    name: 'Test Doctor',
    specialization: 'General Medicine',
    consultationFee: 99,
  });
  await assert.rejects(
    doctor.validate(),
    (error) => error.name === 'ValidationError' && Boolean(error.errors.consultationFee),
  );
});

test('Mongoose validation, duplicate-key, and cast errors map to safe JSON responses', () => {
  const validationResponse = responseDouble();
  errorHandler({
    name: 'ValidationError',
    errors: { phone: { path: 'phone', message: 'Phone number must contain exactly 10 digits.' } },
  }, {}, validationResponse, () => {});
  assert.equal(validationResponse.statusCode, 400);
  assert.deepEqual(validationResponse.body, {
    success: false,
    message: 'Validation failed.',
    errors: ['phone: Phone number must contain exactly 10 digits.'],
  });

  const duplicateResponse = responseDouble();
  errorHandler({ code: 11000, keyPattern: { email: 1 }, message: 'private database details' }, {}, duplicateResponse, () => {});
  assert.equal(duplicateResponse.statusCode, 409);
  assert.deepEqual(duplicateResponse.body, {
    success: false,
    message: 'An account with this email already exists.',
  });

  const castResponse = responseDouble();
  errorHandler({ name: 'CastError', path: 'doctorId', message: 'private cast details' }, {}, castResponse, () => {});
  assert.equal(castResponse.statusCode, 400);
  assert.deepEqual(castResponse.body, { success: false, message: 'Invalid value for doctorId.' });
});
