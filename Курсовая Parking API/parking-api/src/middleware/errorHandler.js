import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { HttpError } from '../utils/httpError.js';

export const notFound = (req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` });
};

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation error',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body' });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002':
        return res.status(409).json({ error: 'Record with this unique value already exists' });
      case 'P2003':
        return res.status(409).json({ error: 'Operation violates a relation (linked records exist)' });
      case 'P2025':
        return res.status(404).json({ error: 'Record not found' });
      case 'P2034':
        return res.status(409).json({ error: 'Concurrent conflict, please retry' });
      default:
        break;
    }
  }

  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
}
