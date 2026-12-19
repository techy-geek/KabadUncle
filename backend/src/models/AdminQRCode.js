import mongoose from 'mongoose';

const adminQRCodeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    upiId: { type: String, required: true, trim: true },
    qrImageUrl: { type: String, required: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const AdminQRCode = mongoose.model('AdminQRCode', adminQRCodeSchema);

