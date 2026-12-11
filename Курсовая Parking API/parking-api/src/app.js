import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes from './routes/auth.routes.js';
import usersRoutes from './routes/users.routes.js';
import carsRoutes from './routes/cars.routes.js';
import spotsRoutes from './routes/spots.routes.js';
import bookingsRoutes from './routes/bookings.routes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }), authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/cars', carsRoutes);
app.use('/api/spots', spotsRoutes);
app.use('/api/bookings', bookingsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
