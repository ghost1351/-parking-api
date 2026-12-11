import { Router } from 'express';
import * as ctrl from '../controllers/bookings.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { bookingCreateSchema, bookingUpdateSchema } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', ctrl.list);
router.post('/', validate(bookingCreateSchema), ctrl.create);
router.get('/:id', ctrl.getById);
router.get('/:id/history', ctrl.history);
router.patch('/:id', validate(bookingUpdateSchema), ctrl.update);
router.delete('/:id', requireRole('admin'), ctrl.remove);

export default router;
