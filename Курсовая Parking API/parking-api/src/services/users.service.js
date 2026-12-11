import { prisma } from '../config/prisma.js';
import { userSelect } from './auth.service.js';

export const list = () => prisma.user.findMany({ select: userSelect, orderBy: { id: 'asc' } });

export const setRole = (id, role) =>
  prisma.user.update({ where: { id }, data: { role }, select: userSelect });
