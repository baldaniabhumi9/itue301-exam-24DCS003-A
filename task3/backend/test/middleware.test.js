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
