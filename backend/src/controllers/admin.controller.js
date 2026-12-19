import { Booking } from '../models/Booking.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildDigitalReceipt } from '../services/receipt.service.js';
import { sendTransactionalEmail } from '../services/notification.service.js';

export const listAllBookings = asyncHandler(async (req, res) => {
  const { status, zoneId } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (zoneId) filter.zoneId = zoneId;

  const bookings = await Booking.find(filter)
    .populate('customerId', 'name phone email')
    .populate('partnerId', 'name phone')
    .populate('zoneId', 'city zoneName minOrderValue doorstepFee')
    .sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, bookings, 'All bookings fetched'));
});

export const verifyBookingCall = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const { outcome } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  booking.phoneVerifiedAt = new Date();
  booking.verifiedByAdminId = req.user._id;
  booking.status = outcome || 'Confirmed';
  await booking.save();

  res.status(200).json(new ApiResponse(200, booking, 'Phone verification logged'));
});

export const assignPartner = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const { partnerId } = req.body;

  const partner = await User.findOne({ _id: partnerId, role: 'partner' });
  if (!partner) throw new ApiError(404, 'Pickup partner not found');

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  booking.partnerId = partner._id;
  booking.status = 'Assigned';
  await booking.save();

  res.status(200).json(new ApiResponse(200, booking, 'Partner assigned'));
});

export const completeAndSettleBooking = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const { paymentMode, paymentRefId } = req.body;

  const booking = await Booking.findById(bookingId).populate('customerId', 'email name');
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!booking.scaleProofPhoto) {
    throw new ApiError(400, 'Cannot complete booking without scale-reading photo proof');
  }

  booking.paymentMode = paymentMode || booking.paymentMode || 'UPI';
  booking.paymentRefId = paymentRefId || booking.paymentRefId;
  booking.status = 'Completed';
  booking.receiptUrl = `/receipts/${booking._id}`;
  await booking.save();

  const receipt = buildDigitalReceipt(booking);

  if (booking.customerId?.email) {
    await sendTransactionalEmail({
      to: booking.customerId.email,
      subject: `Digital Receipt - ${booking.bookingCode}`,
      html: `<p>Hi ${booking.customerName},</p><p>Your scrap pickup (${booking.bookingCode}) is completed. Net Settlement: ₹${booking.netAmount}.</p>`,
    }).catch(() => {});
  }

  res.status(200).json(new ApiResponse(200, { booking, receipt }, 'Booking verified and digital receipt issued'));
});

export const listPartners = asyncHandler(async (_req, res) => {
  const partners = await User.find({ role: 'partner' }).select('name phone email isBlocked');
  res.status(200).json(new ApiResponse(200, partners, 'Partners fetched'));
});

export const toggleBlockUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId);
  if (!user) throw new ApiError(404, 'User not found');
  user.isBlocked = !user.isBlocked;
  await user.save();
  res.status(200).json(new ApiResponse(200, user, `User ${user.isBlocked ? 'blocked' : 'unblocked'}`));
});

export const getAnalytics = asyncHandler(async (_req, res) => {
  const [statusCounts, financialSummary, zoneDemand] = await Promise.all([
    Booking.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { status: 'Completed' } },
      {
        $group: {
          _id: null,
          totalCompleted: { $sum: 1 },
          totalGrossPayout: { $sum: '$grossAmount' },
          totalDoorstepFees: { $sum: '$doorstepFeeApplied' },
          totalNetAmount: { $sum: '$netAmount' },
        },
      },
    ]),
    Booking.aggregate([
      { $group: { _id: '$zoneId', totalBookings: { $sum: 1 } } },
      {
        $lookup: {
          from: 'zones',
          localField: '_id',
          foreignField: '_id',
          as: 'zone',
        },
      },
      { $unwind: { path: '$zone', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          zoneName: '$zone.zoneName',
          city: '$zone.city',
          totalBookings: 1,
        },
      },
    ]),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        statusCounts,
        financialSummary: financialSummary[0] || {
          totalCompleted: 0,
          totalGrossPayout: 0,
          totalDoorstepFees: 0,
          totalNetAmount: 0,
        },
        zoneDemand,
      },
      'Analytics fetched'
    )
  );
});
