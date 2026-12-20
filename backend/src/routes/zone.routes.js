import { Router } from 'express';
import {
  listZones,
  lookupZoneByPincode,
  getZoneAvailability,
  createZone,
  updateZone,
  togglePauseZone,
} from '../controllers/zone.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';

const router = Router();

router.get('/', listZones);
router.get('/lookup', lookupZoneByPincode);
router.get('/:zoneId/availability', getZoneAvailability);
router.post('/', authenticate, authorizeRoles('admin'), createZone);
router.patch('/:zoneId', authenticate, authorizeRoles('admin'), updateZone);
router.patch('/:zoneId/pause', authenticate, authorizeRoles('admin'), togglePauseZone);

export default router;

