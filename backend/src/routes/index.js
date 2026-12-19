import { Router } from 'express';
import authRoutes from './auth.routes.js';
import zoneRoutes from './zone.routes.js';
import rateCardRoutes from './rateCard.routes.js';
import bookingRoutes from './booking.routes.js';
import partnerRoutes from './partner.routes.js';
import adminRoutes from './admin.routes.js';
import qrCodeRoutes from './qrCode.routes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'kabaduncle-api', timestamp: new Date().toISOString() });
});

router.use('/auth', authRoutes);
router.use('/zones', zoneRoutes);
router.use('/rate-cards', rateCardRoutes);
router.use('/bookings', bookingRoutes);
router.use('/partner', partnerRoutes);
router.use('/admin', adminRoutes);
router.use('/qr-codes', qrCodeRoutes);

export default router;

