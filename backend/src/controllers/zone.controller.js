import { Zone } from '../models/Zone.js';
import { Booking } from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listZones = asyncHandler(async (req, res) => {
  const { city } = req.query;
  const filter = city ? { city: new RegExp(`^${city}$`, 'i') } : {};
  const zones = await Zone.find(filter).sort({ city: 1, zoneName: 1 });
  res.status(200).json(new ApiResponse(200, zones, 'Zones fetched'));
});

export const getZoneAvailability = asyncHandler(async (req, res) => {
  const { zoneId } = req.params;
  const { date } = req.query;

  const zone = await Zone.findById(zoneId);
  if (!zone) throw new ApiError(404, 'Zone not found');

  if (!date) {
    return res.status(200).json(new ApiResponse(200, { zone, slots: zone.timeSlots }, 'Zone fetched'));
  }

  const startOfDay = new Date(date);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const counts = await Booking.aggregate([
    {
      $match: {
        zoneId: zone._id,
        slotDate: { $gte: startOfDay, $lte: endOfDay },
        status: { $nin: ['Cancelled'] },
      },
    },
    { $group: { _id: '$slotWindow', bookedCount: { $sum: 1 } } },
  ]);

  const countMap = Object.fromEntries(counts.map((c) => [c._id, c.bookedCount]));
  const slots = zone.timeSlots.map((slot) => ({
    window: slot.window,
    startHour: slot.startHour,
    maxCapacity: slot.maxCapacity,
    bookedCount: countMap[slot.window] || 0,
    available: (countMap[slot.window] || 0) < slot.maxCapacity && !zone.isPaused,
  }));

  res.status(200).json(new ApiResponse(200, { zone, slots }, 'Slot availability fetched'));
});

export const createZone = asyncHandler(async (req, res) => {
  const zone = await Zone.create(req.body);
  res.status(201).json(new ApiResponse(201, zone, 'Zone created'));
});

export const updateZone = asyncHandler(async (req, res) => {
  const zone = await Zone.findByIdAndUpdate(req.params.zoneId, req.body, { new: true, runValidators: true });
  if (!zone) throw new ApiError(404, 'Zone not found');
  res.status(200).json(new ApiResponse(200, zone, 'Zone updated'));
});

export const togglePauseZone = asyncHandler(async (req, res) => {
  const { isPaused, rescheduleToDate } = req.body;
  const zone = await Zone.findByIdAndUpdate(
    req.params.zoneId,
    { isPaused: Boolean(isPaused) },
    { new: true }
  );
  if (!zone) throw new ApiError(404, 'Zone not found');

  let modifiedCount = 0;
  if (isPaused && rescheduleToDate) {
    const result = await Booking.updateMany(
      {
        zoneId: zone._id,
        status: { $in: ['Pending Verification', 'Confirmed', 'Assigned'] },
      },
      {
        $set: {
          slotDate: new Date(rescheduleToDate),
          status: 'Reschedule Required',
        },
      }
    );
    modifiedCount = result.modifiedCount;
  }

  res.status(200).json(
    new ApiResponse(200, { zone, bulkRescheduledCount: modifiedCount }, 'Zone pause status updated')
  );
});
