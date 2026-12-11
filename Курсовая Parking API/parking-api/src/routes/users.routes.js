import { Router } from 'express';
import * as ctrl from '../controllers/users.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { validate } from '../middleware/validate.js';
import { roleSchema } from '../validators/index.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.get('/', ctrl.list);
router.patch('/:id/role', validate(roleSchema), ctrl.setRole);

export default router;
