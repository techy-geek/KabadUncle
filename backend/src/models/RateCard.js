import mongoose from 'mongoose';

const multilingualTextSchema = new mongoose.Schema(
  {
    en: { type: String, required: true, trim: true },
    as: { type: String, trim: true, default: '' },
    hi: { type: String, trim: true, default: '' },
    bn: { type: String, trim: true, default: '' },
    bho: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const rateCardSchema = new mongoose.Schema(
  {
    city: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      enum: ['Paper', 'Plastic', 'Metals', 'Appliances/E-Waste'],
      required: true,
      index: true,
    },
    itemName: { type: multilingualTextSchema, required: true },
    unit: {
      type: String,
      enum: ['kg', 'piece'],
      required: true,
      default: 'kg',
    },
    condition: {
      type: String,
      enum: ['standard', 'working', 'non-working'],
      default: 'standard',
    },
    fixedPrice: { type: Number, required: true, min: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

rateCardSchema.index({
  city: 1,
  'itemName.en': 1,
  condition: 1
},
  {
    unique: true
  });
export const RateCard = mongoose.model('RateCard', rateCardSchema);

