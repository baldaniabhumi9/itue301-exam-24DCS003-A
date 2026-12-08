import mongoose from 'mongoose';
import {
  ACTIVE_APPOINTMENT_STATUSES,
  APPOINTMENT_STATUSES,
  TIME_SLOTS,
  VISIT_TYPES,
} from '../constants/appointments.js';

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: true },
    timeSlot: { type: String, enum: TIME_SLOTS, required: true },
    visitType: { type: String, enum: VISIT_TYPES, required: true },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: 'booked', required: true },
    fee: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

appointmentSchema.index(
  { doctor: 1, date: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ACTIVE_APPOINTMENT_STATUSES } },
  },
);

export default mongoose.model('Appointment', appointmentSchema);
