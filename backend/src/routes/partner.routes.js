import { Router } from 'express';
import { getAssignedPickups, submitPickupWeights } from '../controllers/partner.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { upload } from '../middleware/upload.middleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('partner'));

router.get('/pickups', getAssignedPickups);
router.post(
  '/pickups/:bookingId/submit',
  upload.fields([{ name: 'scaleProofPhoto', maxCount: 1 },{ name: 'deductionPhotos', maxCount: 5 }]),
  submitPickupWeights
);

export default router;

