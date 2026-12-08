import 'dotenv/config';
import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import { APPOINTMENT_STATUSES } from '../constants/appointments.js';

async function migrateAppointments() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI must be set before migrating appointments.');
  }

  mongoose.set('autoIndex', false);
  await mongoose.connect(process.env.MONGO_URI);

  const database = mongoose.connection.db;
  const existingCollections = new Set(
    (await database.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name),
  );
  for (const [legacyName, modelCollection] of [
    ['users', User.collection.name],
    ['doctors', Doctor.collection.name],
    ['appointments', Appointment.collection.name],
  ]) {
    if (!existingCollections.has(legacyName)) continue;
    if (existingCollections.has(modelCollection)) {
      throw new Error(`Both "${legacyName}" and "${modelCollection}" collections exist; resolve the duplicate collections before migrating.`);
    }
    await database.collection(legacyName).rename(modelCollection);
    existingCollections.delete(legacyName);
    existingCollections.add(modelCollection);
  }

  const hasAppointmentCollection = existingCollections.has(Appointment.collection.name);
  const patientMigration = await Appointment.collection.updateMany(
    { patientId: { $exists: false }, patient: { $exists: true } },
    { $rename: { patient: 'patientId' } },
  );
  const doctorMigration = await Appointment.collection.updateMany(
    { doctorId: { $exists: false }, doctor: { $exists: true } },
    { $rename: { doctor: 'doctorId' } },
  );

  const indexes = hasAppointmentCollection ? await Appointment.collection.indexes() : [];
  const legacySlotIndex = indexes.find(({ key }) =>
    key.doctor === 1 && key.date === 1 && key.timeSlot === 1 && key.doctorId === undefined);
  if (legacySlotIndex) {
    await Appointment.collection.dropIndex(legacySlotIndex.name);
  }

  const slotIndexes = indexes.filter(({ key }) =>
    key.doctorId === 1 && key.date === 1 && key.timeSlot === 1);
  const activeStatuses = APPOINTMENT_STATUSES.filter((status) => status !== 'cancelled');
  const duplicateSlots = hasAppointmentCollection
    ? await Appointment.collection.aggregate([
      { $match: { status: { $in: activeStatuses } } },
      {
        $group: {
          _id: { doctorId: '$doctorId', date: '$date', timeSlot: '$timeSlot' },
          count: { $sum: 1 },
        },
      },
      { $match: { count: { $gt: 1 } } },
      { $limit: 1 },
    ]).toArray()
    : [];
  if (duplicateSlots.length) {
    throw new Error('Active duplicate appointment slots exist. Resolve them before creating the unique slot index.');
  }

  for (const index of slotIndexes) {
    const indexedStatuses = index.partialFilterExpression?.status?.$in;
    const isExpectedIndex = index.name === 'active_doctor_slot_unique'
      && index.unique === true
      && JSON.stringify(indexedStatuses) === JSON.stringify(activeStatuses);
    if (!isExpectedIndex) {
      await Appointment.collection.dropIndex(index.name);
    }
  }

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
