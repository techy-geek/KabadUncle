import { Router } from 'express';
import { listQRCodes, createQRCode, toggleQRCode } from '../controllers/qrCode.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { upload } from '../middleware/upload.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', authorizeRoles('admin', 'partner'), listQRCodes);
router.post('/', authorizeRoles('admin'), upload.single('qrImage'), createQRCode);
router.patch('/:qrId/toggle', authorizeRoles('admin'), toggleQRCode);

export default router;

