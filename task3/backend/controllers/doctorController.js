import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';
import { httpError } from '../utils/httpError.js';

export async function listDoctors(req, res) {
  const doctors = await Doctor.find()
    .select('name specialization consultationFee isAvailable isDemo')
    .sort({ name: 1 })
    .lean();

  return res.status(200).json({ success: true, data: doctors });
}

export async function updateAvailability(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError('Doctor id must be a valid ObjectId.', 400);
  }

  if (req.body?.isAvailable !== undefined && typeof req.body.isAvailable !== 'boolean') {
    throw httpError('isAvailable must be a boolean.', 400);
  }

  const doctor = await Doctor.findById(req.params.id);
  if (!doctor) throw httpError('Doctor not found.', 404);

  doctor.isAvailable = req.body?.isAvailable ?? !doctor.isAvailable;
  await doctor.save();

  return res.status(200).json({
    success: true,
    data: {
      doctor: {
        _id: doctor._id,
        name: doctor.name,
        specialization: doctor.specialization,
        consultationFee: doctor.consultationFee,
        isAvailable: doctor.isAvailable,
      },
    },
  });
}
