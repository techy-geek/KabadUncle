import { RateCard } from '../models/RateCard.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listRateCards = asyncHandler(async (req, res) => {
  const { city, category, includeUnavailable } = req.query;
  const filter = {};
  if (city) filter.city = new RegExp(`^${city}$`, 'i');
  if (category) filter.category = category;
  if (includeUnavailable !== 'true') filter.isAvailable = true;

  const rates = await RateCard.find(filter).sort({ category: 1, 'itemName.en': 1 });
  res.status(200).json(new ApiResponse(200, rates, 'Rate cards fetched'));
});

export const createRateCard = asyncHandler(async (req, res) => {
  const rate = await RateCard.create(req.body);
  res.status(201).json(new ApiResponse(201, rate, 'Rate card item created'));
});

export const updateRateCard = asyncHandler(async (req, res) => {
  const rate = await RateCard.findByIdAndUpdate(req.params.rateId, req.body, {
    new: true,
    runValidators: true,
  });
  if (!rate) throw new ApiError(404, 'Rate card item not found');
  res.status(200).json(new ApiResponse(200, rate, 'Rate card item updated'));
});

