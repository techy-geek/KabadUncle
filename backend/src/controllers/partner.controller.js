import { Booking } from '../models/Booking.js';
import { AdminQRCode } from '../models/AdminQRCode.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateSettlement } from '../services/settlement.service.js';
import { uploadImageBuffer } from '../services/storage.service.js';

export const getAssignedPickups = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ partnerId: req.user._id })
    .populate('zoneId', 'city zoneName minOrderValue doorstepFee')
    .sort({ slotDate: 1 });

  const sanitized = bookings.map((b) => {
    const obj = b.toObject();
    if (obj.status === 'Completed' && obj.customerPhone) {
      obj.customerPhone = obj.customerPhone.replace(/.(?=.{4})/g, '*');
    }
    return obj;
  });

  res.status(200).json(new ApiResponse(200, sanitized, 'Assigned pickups fetched'));
});

export const submitPickupWeights = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const booking = await Booking.findOne({ _id: bookingId, partnerId: req.user._id }).populate('zoneId');
  if (!booking) throw new ApiError(404, 'Assigned booking not found');

  if (!['Assigned', 'Picked Up'].includes(booking.status)) {
    throw new ApiError(400, `Cannot submit weights for booking in ${booking.status} status`);
  }

  let actualItems = req.body.actualItems;
  if (typeof actualItems === 'string') {
    actualItems = JSON.parse(actualItems);
  }
  if (!Array.isArray(actualItems) || actualItems.length === 0) {
    throw new ApiError(400, 'actualItems array is required');
  }

  const scaleFile = req.files?.scaleProofPhoto?.[0];
  let scaleProofUrl = req.body.scaleProofPhoto || booking.scaleProofPhoto;
  if (scaleFile) {
    scaleProofUrl = await uploadImageBuffer(scaleFile.buffer, 'kabaduncle/scale-proofs');
  }
  if (!scaleProofUrl) {
    throw new ApiError(400, 'Mandatory scale-reading photo proof is required');
  }

  const settlement = calculateSettlement(actualItems, booking.zoneId);

  booking.actualItems = settlement.computedItems;
  booking.scaleProofPhoto = scaleProofUrl;
  booking.grossAmount = settlement.grossAmount;
  booking.doorstepFeeApplied = settlement.doorstepFeeApplied;
  booking.netAmount = settlement.netAmount;
  booking.status = 'Picked Up';

  if (settlement.requiresCustomerPayment) {
    booking.paymentMode = 'AdminQR';
  }

  await booking.save();

  let activeQR = null;
  if (settlement.requiresCustomerPayment) {
    activeQR = await AdminQRCode.findOne({ isActive: true }).sort({ updatedAt: -1 });
  }

  res.status(200).json(
    new ApiResponse(
      200,
      {
        booking,
        settlement,
        adminQRCode: activeQR,
      },
      'On-site weights submitted for Admin verification'
    )
  );
});
