import { Booking } from '../models/Booking.js';
import { AdminQRCode } from '../models/AdminQRCode.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {RateCard} from '../models/RateCard.js'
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
    try {
      actualItems = JSON.parse(actualItems);
    } catch {
      throw new ApiError(400, 'actualItems must be valid JSON');
    }
  }
  if (!Array.isArray(actualItems) || actualItems.length === 0) {
    throw new ApiError(400, 'actualItems array is required');
  }

  // Mandatory scale-reading photo proof (FR-5.3)
  const scaleFile = req.files?.scaleProofPhoto?.[0];
  let scaleProofUrl = req.body.scaleProofPhoto || booking.scaleProofPhoto;
  if (scaleFile) {
    scaleProofUrl = await uploadImageBuffer(scaleFile.buffer, 'kabaduncle/scale-proofs');
  }
  if (!scaleProofUrl) {
    throw new ApiError(400, 'Mandatory scale-reading photo proof is required');
  }

  // Upload any deduction proof photos (EC-3)
  const deductionPhotoUrls = [];
  if (Array.isArray(req.files?.deductionPhotos)) {
    for (const file of req.files.deductionPhotos) {
      const url = await uploadImageBuffer(file.buffer, 'kabaduncle/deductions');
      deductionPhotoUrls.push(url);
    }
  }

  // Resolve authoritative prices from booking.lockedRates or city RateCard
  const lockedMap = new Map(
    (booking.lockedRates || []).map((lr) => [lr.rateCardId.toString(), lr])
  );
  const rateIds = actualItems.map((i) => i.rateCardId);
  const rateDocs = await RateCard.find({ _id: { $in: rateIds }, city: booking.zoneId.city });
  const rateMap = new Map(rateDocs.map((r) => [r._id.toString(), r]));

  let deductionPhotoCursor = 0;
  const normalizedActualItems = actualItems.map((item) => {
    const rateIdStr = String(item.rateCardId);
    const rateDoc = rateMap.get(rateIdStr);
    const locked = lockedMap.get(rateIdStr);
    if (!rateDoc && !locked) {
      throw new ApiError(400, `Invalid rateCardId: ${rateIdStr}`);
    }

    const quantity = Number(item.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new ApiError(400, 'Each measured item quantity must be greater than 0');
    }

    const deductionAmount = Math.max(0, Number(item.deductionAmount || 0));
    let deductionPhoto = item.deductionPhoto || '';
    if (deductionAmount > 0) {
      if (!item.deductionReason || !item.deductionReason.trim()) {
        throw new ApiError(400, 'deductionReason is required when applying a wet/damaged deduction');
      }
      if (!deductionPhoto && deductionPhotoCursor < deductionPhotoUrls.length) {
        deductionPhoto = deductionPhotoUrls[deductionPhotoCursor++];
      }
      if (!deductionPhoto) {
        throw new ApiError(400, 'Mandatory deduction photo proof is required when applying a deduction');
      }
    }

    return {
      rateCardId: item.rateCardId,
      itemName: rateDoc?.itemName?.en || item.itemName || 'Scrap Item',
      category: rateDoc?.category || item.category || 'Paper',
      unit: locked?.unit || rateDoc?.unit || 'kg',
      condition: locked?.condition || rateDoc?.condition || 'standard',
      lockedPrice: locked ? locked.fixedPrice : rateDoc.fixedPrice,
      quantity,
      deductionAmount,
      deductionReason: item.deductionReason?.trim() || '',
      deductionPhoto,
    };
  });

  const settlement = calculateSettlement(normalizedActualItems, booking.zoneId);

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