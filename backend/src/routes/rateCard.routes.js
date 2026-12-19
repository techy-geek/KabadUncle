import { Router } from 'express';
import { listRateCards, createRateCard, updateRateCard } from '../controllers/rateCard.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';

const router = Router();

router.get('/', listRateCards);
router.post('/', authenticate, authorizeRoles('admin'), createRateCard);
router.patch('/:rateId', authenticate, authorizeRoles('admin'), updateRateCard);

export default router;

