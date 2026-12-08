import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { httpError } from '../utils/httpError.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\d{10}$/;
const PASSWORD_ROUNDS = 12;

function publicUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function register(req, res) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = req.body?.password;
  const phone = req.body?.phone;

  if (!name || !EMAIL_PATTERN.test(email) || typeof password !== 'string' || password.length < 8) {
    throw httpError('Provide a name, valid email, and password of at least 8 characters.', 400);
  }
  if (phone !== undefined && (typeof phone !== 'string' || !PHONE_PATTERN.test(phone))) {
    throw httpError('phone must contain exactly 10 digits.', 400);
  }

  const existingUser = await User.findOne({ email }).select('_id');
  if (existingUser) throw httpError('An account with this email already exists.', 409);

  const passwordHash = await bcrypt.hash(password, PASSWORD_ROUNDS);
  const user = await User.create({
    name,
    email,
    password: passwordHash,
    role: 'patient',
    ...(phone === undefined ? {} : { phone }),
  });

  return res.status(201).json({
    success: true,
    data: { user: publicUser(user) },
  });
}

export async function login(req, res) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = req.body?.password;
  if (!EMAIL_PATTERN.test(email) || typeof password !== 'string' || !password) {
    throw httpError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = user && await bcrypt.compare(password, user.password);
  if (!passwordMatches) throw httpError('Invalid email or password.', 401);

  const token = jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );

  return res.status(200).json({
    success: true,
    data: { user: publicUser(user), token },
  });
}
