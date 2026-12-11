import { Router } from 'express';
import * as ctrl from '../controllers/spots.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { spotCreateSchema, spotUpdateSchema } from '../validators/index.js';

const router = Router();

// Чтение доступно гостям
router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);

// Изменение только для admin
router.post('/', requireAuth, requireRole('admin'), validate(spotCreateSchema), ctrl.create);
router.patch('/:id', requireAuth, requireRole('admin'), validate(spotUpdateSchema), ctrl.update);
router.delete('/:id', requireAuth, requireRole('admin'), ctrl.remove);

export default router;
