import { Router } from 'express';
import * as ctrl from '../controllers/cars.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { carCreateSchema, carUpdateSchema } from '../validators/index.js';

const router = Router();

router.use(requireAuth);
router.get('/', ctrl.list);
router.post('/', validate(carCreateSchema), ctrl.create);
router.patch('/:id', validate(carUpdateSchema), ctrl.update);
router.delete('/:id', ctrl.remove);

export default router;
