import { randomInt } from 'node:crypto';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import { NEXT_APPOINTMENT_STATUS } from '../constants/appointments.js';
import { appointmentEvents } from '../events/appointmentEvents.js';
import { calculateFee } from '../utils/fee.js';
import { httpError } from '../utils/httpError.js';

function dateAtUtcMidnight(date) {
  return new Date(`${date}T00:00:00.000Z`);
}

function appointmentResponse(appointment) {
  return appointment.toObject({ versionKey: false });
}

export async function createAppointment(req, res) {
  const visitType = req.body.visitType ?? 'in-person';
  const doctor = await Doctor.findById(req.body.doctorId);
  if (!doctor) throw httpError('Doctor not found.', 400);
  if (!doctor.isAvailable) throw httpError('This doctor is not accepting appointments.', 400);

  const date = dateAtUtcMidnight(req.body.date);
  const slotQuery = {
    doctorId: doctor._id,
    date,
    timeSlot: req.body.timeSlot,
    status: { $ne: 'cancelled' },
  };
  if (await Appointment.findOne(slotQuery)) {
    throw httpError('This appointment slot is already taken.', 409);
  }

  let appointment;
  try {
    appointment = await Appointment.create({
      appointmentNo: `MS${Date.now()}${randomInt(100000, 1000000)}`,
      patientId: req.user.id,
      doctorId: doctor._id,
      date,
      timeSlot: req.body.timeSlot,
      visitType,
      status: 'booked',
      fee: calculateFee(doctor.consultationFee, visitType),
    });
  } catch (error) {
    if (
      error.code === 11000
      && error.keyPattern?.doctorId
      && error.keyPattern?.date
      && error.keyPattern?.timeSlot
    ) {
      throw httpError('This appointment slot is already taken.', 409);
    }
    throw error;
  }
  await appointment.populate('doctorId', 'name specialization');
  appointmentEvents.emit('appointment-booked', {
    appointmentNo: appointment.appointmentNo,
    doctorName: doctor.name,
    date: date.toISOString().slice(0, 10),
    timeSlot: appointment.timeSlot,
  });

  return res.status(201).json({
    success: true,
    data: { appointment: appointmentResponse(appointment) },
  });
}

export async function listMyAppointments(req, res) {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1 })
    .populate('doctorId', 'name specialization');

  return res.status(200).json({ success: true, data: appointments });
}

export async function listDoctorAppointments(req, res) {
  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) throw httpError('Doctor profile not found.', 404);

  const appointments = await Appointment.find({ doctorId: doctor._id })
    .sort({ date: 1, timeSlot: 1 })
    .populate('patientId', 'name phone');

  return res.status(200).json({ success: true, data: appointments });
}

export async function cancelAppointment(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError('Appointment id must be a valid ObjectId.', 400);
  }

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw httpError('Appointment not found.', 404);
  if (appointment.patientId.toString() !== req.user.id) {
    throw httpError('You can only cancel your own appointments.', 403);
  }
  if (appointment.status !== 'booked') {
    throw httpError('Only booked appointments can be cancelled.', 400);
  }

  appointment.status = 'cancelled';
  await appointment.save();
  await appointment.populate('doctorId', 'name specialization');

  return res.status(200).json({
    success: true,
    data: { appointment: appointmentResponse(appointment) },
  });
}

export async function advanceAppointmentStatus(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError('Appointment id must be a valid ObjectId.', 400);
  }

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) throw httpError('Appointment not found.', 404);

  const doctor = await Doctor.findOne({ userId: req.user.id });
  if (!doctor) throw httpError('Doctor profile not found.', 404);
  if (appointment.doctorId.toString() !== doctor._id.toString()) {
    throw httpError('You can only update appointments assigned to you.', 403);
  }

  const nextStatus = NEXT_APPOINTMENT_STATUS[appointment.status];
  if (!nextStatus || req.body?.status !== nextStatus) {
    throw httpError('Appointment status must advance to the next status in sequence.', 400);
  }

  appointment.status = nextStatus;
  await appointment.save();
  await appointment.populate([
    { path: 'doctorId', select: 'name specialization' },
    { path: 'patientId', select: 'name' },
  ]);

  return res.status(200).json({
    success: true,
    data: { appointment: appointmentResponse(appointment) },
  });
}
