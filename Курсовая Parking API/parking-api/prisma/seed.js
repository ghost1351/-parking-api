import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminHash = await bcrypt.hash('Admin123!', 10);
  const userHash = await bcrypt.hash('User12345!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: { email: 'admin@example.com', name: 'Admin', role: 'admin', passwordHash: adminHash },
  });

  const alice = await prisma.user.upsert({
    where: { email: 'alice@example.com' },
    update: {},
    create: { email: 'alice@example.com', name: 'Alice', role: 'user', passwordHash: userHash },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@example.com' },
    update: {},
    create: { email: 'bob@example.com', name: 'Bob', role: 'user', passwordHash: userHash },
  });

  const zones = ['A', 'B'];
  for (const zone of zones) {
    for (let i = 1; i <= 5; i++) {
      const number = `${zone}-${String(i).padStart(2, '0')}`;
      await prisma.parkingSpot.upsert({
        where: { number },
        update: {},
        create: {
          number,
          zone,
          floor: zone === 'A' ? 1 : 2,
          status: number === 'B-05' ? 'maintenance' : 'available',
          pricePerHour: zone === 'A' ? 300 : 200,
        },
      });
    }
  }

  await prisma.car.upsert({
    where: { plateNumber: '123ABC02' },
    update: {},
    create: { plateNumber: '123ABC02', brand: 'Toyota', model: 'Camry', ownerId: alice.id },
  });
  await prisma.car.upsert({
    where: { plateNumber: '777XYZ05' },
    update: {},
    create: { plateNumber: '777XYZ05', brand: 'Hyundai', model: 'Elantra', ownerId: bob.id },
  });

  console.log('Seed done. Admin:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
