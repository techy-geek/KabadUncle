import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: 'Home' },
    addressLine: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true, default: '' },
    pincode: { type: String, required: true, trim: true },
    zoneId: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone' },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, index: true, sparse: true },
    email: { type: String, trim: true, lowercase: true, index: true, sparse: true },
    firebaseUid: { type: String, unique: true, sparse: true },
    role: {
      type: String,
      enum: ['customer', 'partner', 'admin'],
      default: 'customer',
      index: true,
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'as', 'hi', 'bn', 'bho'],
      default: 'en',
    },
    addresses: [addressSchema],
    isBlocked: { type: Boolean, default: false },
    refreshToken: { type: String, select: false },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);

