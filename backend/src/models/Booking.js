import mongoose from 'mongoose';

const bookingItemSchema = new mongoose.Schema(
  {
    rateCardId: { type: mongoose.Schema.Types.ObjectId, ref: 'RateCard', required: true },
    itemName: { type: String, required: true },
    category: { type: String, required: true },
    unit: { type: String, enum: ['kg', 'piece'], required: true },
    condition: { type: String, enum: ['standard', 'working', 'non-working'], default: 'standard' },
    lockedPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 0 },
    deductionAmount: { type: Number, default: 0, min: 0 },
    deductionReason: { type: String, trim: true, default: '' },
    deductionPhoto: { type: String, default: '' },
    lineTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: { type: String, required: true, unique: true, index: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    partnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true, index: true },

    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true, default: '' },
    pincode: { type: String, required: true, trim: true },

    slotDate: { type: Date, required: true, index: true },
    slotWindow: { type: String, required: true },

    estimatedItems: [bookingItemSchema],
    appliancePhotos: [{ type: String }],
    lockedRates: [
      {
        rateCardId: { type: mongoose.Schema.Types.ObjectId, ref: 'RateCard' },
        fixedPrice: Number,
        unit: String,
        condition: String,
      },
    ],
    actualItems: [bookingItemSchema],

    scaleProofPhoto: { type: String, default: '' },
    grossAmount: { type: Number, default: 0 },
    doorstepFeeApplied: { type: Number, default: 0 },
    netAmount: { type: Number, default: 0 },

    paymentMode: {
      type: String,
      enum: ['UPI', 'Cash', 'AdminQR', null],
      default: null,
    },
    paymentRefId: { type: String, trim: true, default: '' },
    phoneVerifiedAt: { type: Date, default: null },
    verifiedByAdminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },

    status: {
      type: String,
      enum: [
        'Pending Verification',
        'Confirmed',
        'Assigned',
        'Picked Up',
        'Completed',
        'Cancelled',
        'Reschedule Required',
      ],
      default: 'Pending Verification',
      index: true,
    },
    receiptUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Booking = mongoose.model('Booking', bookingSchema);
