import { Router } from 'express';
import {
  listAllBookings,
  verifyBookingCall,
  assignPartner,
  completeAndSettleBooking,
  listPartners,
  toggleBlockUser,
  getAnalytics,
} from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorizeRoles } from '../middleware/rbac.middleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/bookings', listAllBookings);
router.patch('/bookings/:bookingId/verify', verifyBookingCall);
router.patch('/bookings/:bookingId/assign', assignPartner);
router.patch('/bookings/:bookingId/complete', completeAndSettleBooking);

router.get('/partners', listPartners);
router.patch('/users/:userId/block', toggleBlockUser);
router.get('/analytics', getAnalytics);

export default router;

