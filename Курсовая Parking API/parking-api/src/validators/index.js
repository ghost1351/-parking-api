import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().min(1).max(100),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const roleSchema = z.object({
  role: z.enum(['user', 'admin']),
});

export const carCreateSchema = z.object({
  plateNumber: z.string().trim().toUpperCase().min(3).max(20),
  brand: z.string().trim().min(1).max(50),
  model: z.string().trim().min(1).max(50),
});

export const carUpdateSchema = carCreateSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required' });

export const spotCreateSchema = z.object({
  number: z.string().trim().min(1).max(20),
  zone: z.string().trim().min(1).max(20),
  floor: z.number().int().default(1),
  status: z.enum(['available', 'maintenance']).default('available'),
  pricePerHour: z.number().positive(),
});

export const spotUpdateSchema = spotCreateSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required' });

export const bookingCreateSchema = z
  .object({
    spotId: z.number().int().positive(),
    carId: z.number().int().positive(),
    startTime: z.coerce.date(),
    endTime: z.coerce.date(),
  })
  .refine((d) => d.endTime > d.startTime, {
    message: 'endTime must be later than startTime',
    path: ['endTime'],
  });

export const bookingUpdateSchema = z
  .object({
    startTime: z.coerce.date().optional(),
    endTime: z.coerce.date().optional(),
    status: z.enum(['cancelled', 'completed']).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: 'At least one field is required' });

export const bookingListQuerySchema = z.object({
  status: z.enum(['active', 'completed', 'cancelled']).optional(),
});

export const spotListQuerySchema = z.object({
  zone: z.string().optional(),
  status: z.enum(['available', 'maintenance']).optional(),
});
