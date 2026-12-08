import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';

async function provisionDoctor() {
  const {
    MONGO_URI,
    DOCTOR_NAME,
    DOCTOR_EMAIL,
    DOCTOR_PASSWORD,
    DOCTOR_SPECIALIZATION,
    DOCTOR_CONSULTATION_FEE,
  } = process.env;

  const consultationFee = Number(DOCTOR_CONSULTATION_FEE);
  if (
    !MONGO_URI
    || !DOCTOR_NAME?.trim()
    || !DOCTOR_EMAIL?.trim()
    || !DOCTOR_PASSWORD
    || DOCTOR_PASSWORD.length < 8
    || !DOCTOR_SPECIALIZATION?.trim()
    || !Number.isFinite(consultationFee)
    || consultationFee < 100
    || consultationFee > 5000
  ) {
    throw new Error(
      'Set MONGO_URI, DOCTOR_NAME, DOCTOR_EMAIL, DOCTOR_PASSWORD (8+ characters), DOCTOR_SPECIALIZATION, and DOCTOR_CONSULTATION_FEE (100 to 5000).',
    );
  }

  await mongoose.connect(MONGO_URI);
  const email = DOCTOR_EMAIL.trim().toLowerCase();
  const password = await bcrypt.hash(DOCTOR_PASSWORD, 12);
  const user = await User.findOneAndUpdate(
    { email },
    {
      $set: {
        name: DOCTOR_NAME.trim(),
        email,
        password,
        role: 'doctor',
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );
  await Doctor.findOneAndUpdate(
    { userId: user._id },
    {
      $set: {
        userId: user._id,
        name: DOCTOR_NAME.trim(),
        specialization: DOCTOR_SPECIALIZATION.trim(),
        consultationFee,
        isAvailable: true,
        isDemo: false,
      },
    },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );

  console.log(`Provisioned doctor account and provider profile for ${email}.`);
}

try {
  await provisionDoctor();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
