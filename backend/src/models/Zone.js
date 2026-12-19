import mongoose from 'mongoose';

const timeSlotSchema = new mongoose.Schema(
  {
    window: { type: String, required: true, trim: true },
    startHour: { type: Number, required: true },
    maxCapacity: { type: Number, required: true, min: 1, default: 10 },
  },
  { _id: false }
);

const zoneSchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    zoneName: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    pincodes: [{ type: String, required: true, trim: true }],
    activeDays: [
      {
        type: String,
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      },
    ],
    timeSlots: [timeSlotSchema],
    isPaused: { type: Boolean, default: false },
    minOrderValue: { type: Number, required: true, min: 0, default: 150 },
    doorstepFee: { type: Number, required: true, min: 0, default: 50 },
  },
  { timestamps: true }
);

export const Zone = mongoose.model('Zone', zoneSchema);
