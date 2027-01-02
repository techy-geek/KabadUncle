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

// verify booking call and assignPartner
export const verifyBookingCall = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const outcome = req.body.outcome || 'Confirmed';
  const allowedOutcomes = ['Confirmed', 'Reschedule Required', 'Cancelled'];
  if (!allowedOutcomes.includes(outcome)) throw new ApiError(400, 'Invalid outcome');

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!['Pending Verification', 'Reschedule Required'].includes(booking.status)) {
    throw new ApiError(400, `Cannot verify booking in ${booking.status} state`);
  }
  booking.phoneVerifiedAt = new Date();
  booking.verifiedByAdminId = req.user._id;
  booking.status = outcome;
  await booking.save();
  res.status(200).json(new ApiResponse(200, booking, `Phone call verification ${outcome} successfully`))
})


export const assignPartner = asyncHandler(async(req,res)=>{
  const {bookingId} = req.params;
  const {partnerId} = req.body;
  if(!partnerId) throw new ApiError(400,'Partner id not found');
  const partner = await User.findOne({_id:partnerId,role:'partner'});
  if(!partner) throw new ApiError(404,'Partner not found');

  const booking = await Booking.findById(bookingId);
  if(!booking) throw new ApiError(404,'Booking not found');
  if(!['Confirmed','Reschedule Required'].includes(booking.status)) throw new ApiError(400,'Booking cannot be assigned');
  booking.partnerId = partner._id;
  booking.status = 'Assigned';
  await booking.save();
  res.status(200).json(new ApiResponse(200,booking,'Partner assigned successfully'));

})

export const completeAndSettleBooking = asyncHandler(async(req,res) => {
  const {bookingId} = req.params;
  const {paymentMode,paymentRefId} = req.body;
  const booking = await Booking.findById(bookingId).populate('customerId','email name');
  if(!booking) throw new ApiError(404,"Booking not found");
  if(booking.status !== 'Picked Up'){
    throw new ApiError(400,'Booking must be in picked up status before completion');
  }
  if(!booking.scaleProofPhoto) throw new ApiError(400,'Scale proof photo not uploaded');
  // TODO: add
  const finalPaymentMode = paymentMode || booking.paymentMode || 'UPI';
  if(!['UPI','Cash','AdminQR'].includes(finalPaymentMode)){
    throw new ApiError(400,'Payment mode must be UPI,Cash or Admin QR');
  }
  if(['UPI','AdminQR'].includes(finalPaymentMode) && !(paymentRefId || booking.paymentRefId)){
    throw new ApiError(400,'Payment Reference ID is required for AdminQR payment mode');
  }
  booking.paymentMode = finalPaymentMode;
  booking.paymentRefId = paymentRefId || booking.paymentRefId;
  booking.status = 'Completed';
  booking.receiptUrl = `receipts/${booking._id}`;
  await booking.save();
  const receipt = buildDigitalReceipt(booking);

    await sendTransactionalEmail({
    to: booking.customerId?.email,
    subject: `Digital Receipt - ${booking.bookingCode}`,
    html: `<p>Hi ${booking.customerName},</p><p>Your scrap pickup (${booking.bookingCode}) is completed. Net Settlement: ₹${booking.netAmount} (${booking.paymentMode} Ref: ${booking.paymentRefId || 'Cash'}).</p>`,
  }).catch((err) => console.error('Email notification failed:', err.message));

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
  const [statusCounts, financialSummary, zoneDemand, dailyPickups, kgByCategory] = await Promise.all([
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
    Booking.aggregate([
      { $match: { status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$slotDate' } },
          totalPickups: { $sum: 1 },
          completedPickups: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { status: 'Completed' } },
      { $unwind: { path: '$actualItems', preserveNullAndEmptyArrays: false } },
      { $match: { 'actualItems.unit': 'kg' } },
      {
        $group: {
          _id: '$actualItems.category',
          totalKg: { $sum: '$actualItems.quantity' },
        },
      },
      { $sort: { totalKg: -1 } },
    ]),
  ]);

  const totalKgCollected = Number(
    kgByCategory.reduce((sum, item) => sum + (item.totalKg || 0), 0).toFixed(2)
  );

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
        totalKgCollected,
        kgByCategory,
        dailyPickups,
        zoneDemand,
      },
      'Analytics fetched'
    )
  );
});