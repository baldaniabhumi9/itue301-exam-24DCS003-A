import 'dotenv/config';
import mongoose from 'mongoose';
import Doctor from '../models/Doctor.js';

const DEMO_DOCTORS = [
  {
    name: 'Dr. Avery Demo',
    specialization: 'Cardiology',
    consultationFee: 500,
    isAvailable: true,
    isDemo: true,
  },
  {
    name: 'Dr. Morgan Sample',
    specialization: 'Dermatology',
    consultationFee: 400,
    isAvailable: true,
    isDemo: true,
  },
  {
    name: 'Dr. Jordan Test',
    specialization: 'Paediatrics',
    consultationFee: 350,
    isAvailable: true,
    isDemo: true,
  },
];

async function seedDemoDoctors() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be set before seeding demo providers.');
  }

  await mongoose.connect(process.env.MONGO_URI);
  const existingCount = await Doctor.countDocuments();
  if (existingCount > 0) {
    console.log(`Skipped demo seed; ${existingCount} provider profile(s) already exist.`);
    return;
  }

  await Doctor.insertMany(DEMO_DOCTORS);
  console.log(`Added ${DEMO_DOCTORS.length} clearly labelled demo provider profiles.`);
}

try {
  await seedDemoDoctors();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
