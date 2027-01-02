import { Zone } from '../models/Zone.js';
import { Booking } from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const listZones = asyncHandler(async (req, res) => {
  const { city, pincode } = req.query;
  const filter = {};
  if (city) filter.city = new RegExp(`^${city}`, 'i');
  if (pincode) filter.pincodes = pincode.trim();
  const zones = await Zone.find(filter).sort({ city: 1, zoneName: 1 });
  res.status(200).json(new ApiResponse(200, zones, 'Zones fetched'));
});

export const lookupZoneByPincode = asyncHandler(async (req, res) => {
  const { pincode } = req.query;
  if (!pincode || !pincode.trim()) {
    throw new ApiError(400, 'Pincode query parameter is required');
  }
  const zone = await Zone.findOne({ pincodes: pincode.trim() });
  if (!zone) {
    return res.status(404).json(new ApiResponse(404, { serviceable: false, zone: null }, 'Sorry, this pincode is not serviceable yet'));
  }
  res.status(200).json(
    new ApiResponse(
      200,
      {
        serviceable: !zone.isPaused,
        zone,
      },
      zone.isPaused ? 'Zone is temporarily paused' : 'Pincode is serviceable'
    )
  );
});

export const getZoneAvailability = asyncHandler(async (req, res) => {
  const { zoneId } = req.params;
  const { date } = req.query;

  const zone = await Zone.findById(zoneId);
  if (!zone) throw new ApiError(404, 'Zone not found');

  if (!date) {
    return res.status(200).json(new ApiResponse(200, { zone, slots: zone.timeSlots }, 'Zone fetched'));
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, 'Invalid data format, Use YYYY-MM-DD');
  }
  const dayName = WEEKDAYS[parsedDate.getUTCDay()];
  const isOperatingDay = zone.activeDays.includes(dayName);
  const startOfDay = new Date(parsedDate);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(parsedDate);
  endOfDay.setUTCHours(23, 59, 59, 999);
  const counts = await Booking.aggregate([{
    $match: {
      zoneId: zone._id,
      slotDate: {
        $gte: startOfDay,
        $lte: endOfDay
      },
      status: { $nin: ['Cancelled'] }
    }

  },
{ $group: { _id: '$slotWindow', bookedCount: { $sum: 1 } } },
  ]);

  const countMap = Object.fromEntries(counts.map((c)=>[c._id,c.bookedCount]));
   const slots = zone.timeSlots.map((slot) => ({
    window: slot.window,
    startHour: slot.startHour,
    maxCapacity: slot.maxCapacity,
    bookedCount: countMap[slot.window] || 0,
    available: !zone.isPaused && isOperatingDay && (countMap[slot.window] || 0) < slot.maxCapacity,
  }));

  res.status(200).json(
    new ApiResponse(
      200,
      {
        zone,
        date,
        dayName,
        isOperatingDay,
        isPaused: zone.isPaused,
        slots,
      },
      'Slot availability fetched'
    )
  );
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
