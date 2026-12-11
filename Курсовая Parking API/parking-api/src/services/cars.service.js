import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

async function getAccessible(user, id) {
  const car = await prisma.car.findUnique({ where: { id } });
  if (!car) throw new HttpError(404, 'Car not found');
  if (user.role !== 'admin' && car.ownerId !== user.id) {
    throw new HttpError(403, 'Access denied');
  }
  return car;
}

export const list = (user) =>
  prisma.car.findMany({
    where: user.role === 'admin' ? {} : { ownerId: user.id },
    orderBy: { id: 'asc' },
  });

// ownerId берётся из JWT, а не из тела запроса
export const create = (user, data) => prisma.car.create({ data: { ...data, ownerId: user.id } });

export async function update(user, id, data) {
  await getAccessible(user, id);
  return prisma.car.update({ where: { id }, data });
}

export async function remove(user, id) {
  await getAccessible(user, id);
  await prisma.car.delete({ where: { id } });
}
