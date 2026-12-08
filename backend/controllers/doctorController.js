import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';
import { DOCTORS_CACHE_KEY, doctorCache } from '../utils/doctorCache.js';
import { httpError } from '../utils/httpError.js';

export async function listDoctors(req, res) {
  const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
  if (cachedDoctors !== undefined) {
    return res
      .set('X-Cache', 'HIT')
      .status(200)
      .json({ success: true, data: cachedDoctors });
  }

  const doctors = await Doctor.find()
    .select('name specialization consultationFee isAvailable isDemo')
    .sort({ name: 1 })
    .lean();

  doctorCache.set(DOCTORS_CACHE_KEY, doctors);
  return res
    .set('X-Cache', 'MISS')
    .status(200)
    .json({ success: true, data: doctors });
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
  doctorCache.del(DOCTORS_CACHE_KEY);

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
