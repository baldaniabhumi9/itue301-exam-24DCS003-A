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
    isAvailable: false,
    isDemo: true,
  },
];

async function seedDemoDoctors() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be set before seeding demo providers.');
  }

  await mongoose.connect(process.env.MONGO_URI);
  for (const doctor of DEMO_DOCTORS) {
    await Doctor.updateOne(
      { name: doctor.name, isDemo: true },
      { $set: doctor },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }

  console.log(`Ensured ${DEMO_DOCTORS.length} demo providers, including one unavailable provider.`);
}

try {
  await seedDemoDoctors();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
