import { Router } from 'express';
import {
  createBooking,
  getMyBookings,
  getMySummary,
  rescheduleOrCancelBooking,
  getDigitalReceipt,
  getBookingById,
} from '../controllers/booking.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';
import { upload } from '../middleware/upload.middleware.js';

const router = Router();

router.use(authenticate);

router.post('/', authorizeRoles('customer', 'admin'), upload.array('appliancePhotos', 6), createBooking);
router.get('/my', authorizeRoles('customer'), getMyBookings);
router.get('/my/summary',authorizeRoles('customer'),getMySummary);
router.get('/:bookingId',authorizeRoles('customer'),getBookingById);
router.patch('/:bookingId/modify', authorizeRoles('customer'), rescheduleOrCancelBooking);
router.get('/:bookingId/receipt', authorizeRoles('customer', 'admin'), getDigitalReceipt);

export default router;

