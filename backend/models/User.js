import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    phone: { type: String, match: [/^\d{10}$/, 'Phone number must contain exactly 10 digits.'] },
    role: { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient', required: true },
  },
  { timestamps: true, collection: 'User' },
);

export default mongoose.model('User', userSchema);
