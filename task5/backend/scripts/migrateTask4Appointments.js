import 'dotenv/config';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';

async function migrateAppointments() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be set before migrating appointments.');
  }

  mongoose.set('autoIndex', false);
  await mongoose.connect(process.env.MONGO_URI);

  const collections = await mongoose.connection.db
    .listCollections({ name: Appointment.collection.name }, { nameOnly: true })
    .toArray();
  const indexes = collections.length ? await Appointment.collection.indexes() : [];
  const legacySlotIndex = indexes.find(({ key }) =>
    key.doctor === 1 && key.date === 1 && key.timeSlot === 1 && key.doctorId === undefined);
  if (legacySlotIndex) {
    await Appointment.collection.dropIndex(legacySlotIndex.name);
  }

  const patientMigration = await Appointment.collection.updateMany(
    { patientId: { $exists: false }, patient: { $exists: true } },
    { $rename: { patient: 'patientId' } },
  );
  const doctorMigration = await Appointment.collection.updateMany(
    { doctorId: { $exists: false }, doctor: { $exists: true } },
    { $rename: { doctor: 'doctorId' } },
  );

  await Appointment.createIndexes();
  console.log(
    `Migrated ${patientMigration.modifiedCount} patient reference(s) and ${doctorMigration.modifiedCount} doctor reference(s).`,
  );
}

try {
  await migrateAppointments();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
