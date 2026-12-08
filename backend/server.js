import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import { connectDatabase } from './config/database.js';
import './listeners/reminderListener.js';

const port = Number(process.env.PORT || 5050);

async function startServer() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error('MONGO_URI and JWT_SECRET must be set before starting the API.');
    process.exitCode = 1;
    return;
  }

  try {
    await connectDatabase(process.env.MONGO_URI);
  } catch {
    console.error('Unable to connect to MongoDB. Check MONGO_URI and ensure the database is running.');
    process.exitCode = 1;
    return;
  }

  const server = app.listen(port, () => {
    console.log(`MediSlot API listening on port ${port}.`);
  });

  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => {
      server.close(() => {
        mongoose.disconnect().finally(() => process.exit(0));
      });
    });
  }
}

startServer();
