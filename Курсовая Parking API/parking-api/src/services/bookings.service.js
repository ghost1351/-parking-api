import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/httpError.js';

const isAdmin = (user) => user.role === 'admin';

// Связанный запрос Prisma include/select: бронь + место + авто
const bookingInclude = {
  spot: { select: { id: true, number: true, zone: true, floor: true, pricePerHour: true } },
  car: { select: { id: true, plateNumber: true, brand: true, model: true } },
};

function assertAccess(user, booking) {
  if (!isAdmin(user) && booking.userId !== user.id) {
    throw new HttpError(403, 'Access denied');
  }
}

async function findOrThrow(tx, id, include) {
  const booking = await tx.booking.findUnique({ where: { id }, include });
  if (!booking) throw new HttpError(404, 'Booking not found');
  return booking;
}

async function assertNoOverlap(tx, { spotId, startTime, endTime, excludeId }) {
  const conflict = await tx.booking.findFirst({
    where: {
      spotId,
      status: 'active',
      startTime: { lt: endTime },
      endTime: { gt: startTime },
      ...(excludeId && { id: { not: excludeId } }),
    },
  });
  if (conflict) throw new HttpError(409, 'Spot is already booked for this period');
}

const serializable = { isolationLevel: 'Serializable' };

export const list = (user, { status }) =>
  prisma.booking.findMany({
    where: { ...(isAdmin(user) ? {} : { userId: user.id }), ...(status && { status }) },
    include: bookingInclude,
    orderBy: { startTime: 'desc' },
  });

export async function getById(user, id) {
  const booking = await findOrThrow(prisma, id, {
    ...bookingInclude,
    user: { select: { id: true, name: true, email: true } },
  });
  assertAccess(user, booking);
  return booking;
}

export function create(user, { spotId, carId, startTime, endTime }) {
  return prisma.$transaction(async (tx) => {
    const spot = await tx.parkingSpot.findUnique({ where: { id: spotId } });
    if (!spot) throw new HttpError(404, 'Spot not found');
    if (spot.status !== 'available') throw new HttpError(400, 'Spot is under maintenance');

    const car = await tx.car.findUnique({ where: { id: carId } });
    if (!car) throw new HttpError(404, 'Car not found');
    if (car.ownerId !== user.id) throw new HttpError(403, 'You can book only with your own car');

    await assertNoOverlap(tx, { spotId, startTime, endTime });

    // userId берётся из JWT, а не из тела запроса
    const booking = await tx.booking.create({
      data: { userId: user.id, carId, spotId, startTime, endTime },
      include: bookingInclude,
    });
    await tx.bookingHistory.create({
      data: { bookingId: booking.id, changedById: user.id, action: 'created' },
    });
    return booking;
  }, serializable);
}

export function update(user, id, data) {
  return prisma.$transaction(async (tx) => {
    const booking = await findOrThrow(tx, id);
    assertAccess(user, booking);

    if (booking.status !== 'active') {
      throw new HttpError(409, 'Only active bookings can be changed');
    }
    if (data.status === 'completed' && !isAdmin(user)) {
      throw new HttpError(403, 'Only admin can mark booking as completed');
    }

    const startTime = data.startTime ?? booking.startTime;
    const endTime = data.endTime ?? booking.endTime;
    if (endTime <= startTime) throw new HttpError(400, 'endTime must be later than startTime');

    if (!data.status) {
      await assertNoOverlap(tx, { spotId: booking.spotId, startTime, endTime, excludeId: id });
    }

    const updated = await tx.booking.update({
      where: { id },
      data: { startTime, endTime, ...(data.status && { status: data.status }) },
      include: bookingInclude,
    });

    await tx.bookingHistory.create({
      data: { bookingId: id, changedById: user.id, action: data.status ?? 'updated' },
    });
    return updated;
  }, serializable);
}

export async function remove(id) {
  await findOrThrow(prisma, id);
  await prisma.booking.delete({ where: { id } }); // история удаляется каскадно
}

export async function history(user, id) {
  const booking = await findOrThrow(prisma, id);
  assertAccess(user, booking);
  return prisma.bookingHistory.findMany({
    where: { bookingId: id },
    orderBy: { createdAt: 'asc' },
    include: { changedBy: { select: { id: true, name: true } } },
  });
}
