import mongoose from 'mongoose';
import { TIME_SLOTS, VISIT_TYPES } from '../constants/appointments.js';

function isValidDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body ?? {};

  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'doctorId must be a valid ObjectId.' });
  }

  if (!isValidDateOnly(date)) {
    return res.status(400).json({ success: false, message: 'date must be a valid YYYY-MM-DD date.' });
  }

  if (date < new Date().toISOString().slice(0, 10)) {
    return res.status(400).json({ success: false, message: 'date cannot be in the past.' });
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: 'timeSlot is not available.' });
  }

  if (visitType !== undefined && !VISIT_TYPES.includes(visitType)) {
    return res.status(400).json({ success: false, message: 'visitType must be in-person or video.' });
  }

  return next();
}
