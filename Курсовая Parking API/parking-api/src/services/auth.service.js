import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

export const userSelect = { id: true, email: true, name: true, role: true, createdAt: true };

function signToken(user) {
  return jwt.sign({ role: user.role }, env.jwtSecret, {
    subject: String(user.id),
    expiresIn: env.jwtExpiresIn,
  });
}

export async function register({ email, name, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new HttpError(409, 'Email already registered');

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  // Публичная регистрация ВСЕГДА создаёт роль user
  return prisma.user.create({
    data: { email, name, passwordHash, role: 'user' },
    select: userSelect,
  });
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new HttpError(401, 'Invalid email or password');

  const { passwordHash, ...safeUser } = user;
  return { token: signToken(user), user: safeUser };
}
