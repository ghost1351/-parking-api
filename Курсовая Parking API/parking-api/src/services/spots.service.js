import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

export const list = ({ zone, status }) =>
  prisma.parkingSpot.findMany({
    where: { ...(zone && { zone }), ...(status && { status }) },
    orderBy: { number: 'asc' },
  });

export async function getById(id) {
  const spot = await prisma.parkingSpot.findUnique({ where: { id } });
  if (!spot) throw new HttpError(404, 'Spot not found');
  return spot;
}

export const create = (data) => prisma.parkingSpot.create({ data });

export async function update(id, data) {
  await getById(id);
  return prisma.parkingSpot.update({ where: { id }, data });
}

export async function remove(id) {
  await getById(id);
  await prisma.parkingSpot.delete({ where: { id } });
}
