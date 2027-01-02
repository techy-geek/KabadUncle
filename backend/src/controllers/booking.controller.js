import { Booking } from '../models/Booking.js';
import { RateCard } from '../models/RateCard.js';
import { Zone } from '../models/Zone.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateBookingCode } from '../utils/bookingCode.js';
import { buildDigitalReceipt } from '../services/receipt.service.js';
import { uploadImageBuffer } from '../services/storage.service.js';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const createBooking = asyncHandler(async (req,res) => {
  const{
    customerName,
    customerPhone,
    address,
    landmark,
    pincode,
    zoneId,
    slotDate,
    slotWindow,
  } = req.body;
  if(!customerName || !customerPhone || !address || !zoneId || !slotDate || !slotWindow){
    throw new ApiError(400, 'All required fields must be provided');
  }

  let estimatedItems = req.body.estimatedItems;
  if(typeof estimatedItems === 'string'){
    try{
      estimatedItems = JSON.parse(estimatedItems);
    }catch{
      throw new ApiError(400, 'Invalid estimatedItems format. Must be valid JSON.');
    }
  }
  if(!Array.isArray(estimatedItems) || estimatedItems.length === 0){
    throw new ApiError(400, 'At least one item must be selected');
  }
  const activeCount = await Booking.countDocuments({
    customerId: req.user._id,
    status: { $in: ['Pending Verification', 'Confirmed', 'Assigned', 'Picked Up'] },
  });
  if (activeCount >= 3) {
    throw new ApiError(429, 'Maximum 3 active bookings allowed per user');
  }

  const zone = await Zone.findById(zoneId);
  if (!zone) throw new ApiError(404, 'Selected zone not found');
  if (zone.isPaused) throw new ApiError(400, 'Selected zone is temporarily paused');
  if (!zone.pincodes.includes(pincode)) {
    throw new ApiError(400, 'Selected pincode is not serviceable in this zone');
  }

  const parsedDate = new Date(slotDate);
  if(Number.isNaN(parsedDate.getTime())){
    throw new ApiError(400, 'Invalid date format');
  }

  const dayName = WEEKDAYS[parsedDate.getUTCDay()];
  if (!zone.activeDays.includes(dayName)) {
    throw new ApiError(400, `Pickups in ${zone.zoneName} are only available on: ${zone.activeDays.join(', ')}`);
  }

  const slotConfig = zone.timeSlots.find((s) => s.window === slotWindow);
  if (!slotConfig) throw new ApiError(400, 'Invalid time slot for this zone');

  const startOfDay = new Date(parsedDate);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(parsedDate);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const slotBookings = await Booking.countDocuments({
    zoneId: zone._id,
    slotDate: { $gte: startOfDay, $lte: endOfDay },
    slotWindow,
    status: { $nin: ['Cancelled'] },
  });
  if (slotBookings >= slotConfig.maxCapacity) {
    throw new ApiError(409, 'Selected time slot is full. Please choose another slot.');
  }

  const rateIds = estimatedItems.map((i) => i.rateCardId);
  const rateDocs = await RateCard.find({ _id: { $in: rateIds }, city: zone.city, isAvailable: true });
  const rateMap = new Map(rateDocs.map((r) => [r._id.toString(), r]));

  const lockedRates = [];
  const normalizedEstimatedItems = estimatedItems.map((item) => {
    const rate = rateMap.get(String(item.rateCardId));
    if (!rate) {
      throw new ApiError(400, 'Invalid or unavailable scrap item selected');
    }
    const quantity = Number(item.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new ApiError(400, `Quantity for ${rate.itemName.en} must be greater than 0`);
    }

    lockedRates.push({
      rateCardId: rate._id,
      fixedPrice: rate.fixedPrice,
      unit: rate.unit,
      condition: rate.condition,
    });

    return {
      rateCardId: rate._id,
      itemName: rate.itemName.en,
      category: rate.category,
      unit: rate.unit,
      condition: rate.condition,
      lockedPrice: rate.fixedPrice,
      quantity: Number(item.quantity || 0),
      lineTotal: Number((rate.fixedPrice * Number(item.quantity || 0)).toFixed(2)),
    };
  });

  const applianceCount = normalizedEstimatedItems.filter((item)=>item.category === 'Appliances/E-Waste').reduce((sum,item)=>sum+item.quantity,0);
  const maxAllowedPhotos = applianceCount * 2;
  if(Array.isArray(req.files) && req.files.length > maxAllowedPhotos){
    throw new ApiError(400,applianceCount === 0 ? 'Appliances photos are not allowed' : `Exceeded maximum allowed photos. Uploaded ${req.files.length}`);
  } 

  const appliancePhotos = [];
  if(Array.isArray(req.files) && req.files.length > 0){
    for(const file of req.files){
      const url = await uploadImageBuffer(file.buffer,'kabaduncle/appliances');
      appliancePhotos.push(url);
    }
  }

  const booking = await Booking.create({
    bookingCode: generateBookingCode(),
    customerId: req.user._id,
    zoneId: zone._id,
    customerName,
    customerPhone,
    address,
    landmark,
    pincode,
    slotDate: parsedDate,
    slotWindow,
    estimatedItems: normalizedEstimatedItems,
    appliancePhotos,
    lockedRates,
    status: 'Pending Verification',
  });

  res.status(201).json(new ApiResponse(201, booking, 'Pickup booking created'));
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const {view , status} = req.query;
  const filter = {customerId : req.user._id};
  if(status){
    filter.status = status;
  }
  else if(view === 'active'){
    filter.status = {$in : ['Pending Verification', 'Confirmed', 'Assigned','Picked Up','Reschedule Required']};
  }
  else if(view === 'history'){
    filter.status = {$in : ['Completed', 'Cancelled']};
  }

  const bookings = await Booking.find(filter).populate('zoneId', 'city zoneName minOrderValue doorstepFee').sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, bookings, 'Customer bookings fetched'));
});

export const getMySummary = asyncHandler(async (req, res) => {
  const customerId = req.user._id;

  const [financialAgg, kgAgg, activePickups] = await Promise.all([
    // Calculates total completed pickups and total money earned directly inside MongoDB:
    Booking.aggregate([
      { $match: { customerId, status: 'Completed' } },
      {
        $group: {
          _id: null,
          completedPickups: { $sum: 1 },
          totalMoneyEarned: {
            $sum: { $cond: [{ $gt: ['$netAmount', 0] }, '$netAmount', 0] },
          },
        },
      },
    ]),
    // Adds up all quantities measured in kilograms across every completed booking
    Booking.aggregate([
      { $match: { customerId, status: 'Completed' } },
      { $unwind: { path: '$actualItems', preserveNullAndEmptyArrays: false } },
      { $match: { 'actualItems.unit': 'kg' } },
      {
        $group: {
          _id: null,
          totalKgRecycled: { $sum: '$actualItems.quantity' },
        },
      },
    ]),
    Booking.countDocuments({
      customerId,
      status: { $in: ['Pending Verification', 'Confirmed', 'Assigned', 'Picked Up', 'Reschedule Required'] },
    }),
  ]);
  // . Adding ?. tells JS: "if the left side is undefined or null, stop and return undefined instead of crashing
  const completedPickups = financialAgg[0]?.completedPickups || 0;
  const totalMoneyEarned = Number((financialAgg[0]?.totalMoneyEarned || 0).toFixed(2));
  const totalKgRecycled = Number((kgAgg[0]?.totalKgRecycled || 0).toFixed(2));

  res.status(200).json(
    new ApiResponse(
      200,
      {
        activePickups,
        completedPickups,
        totalMoneyEarned,
        totalKgRecycled,
        estimatedCo2SavedKg: Number((totalKgRecycled * 1.8).toFixed(1)),
      },
      'Customer summary fetched'
    )
  );
}); 


export const getBookingById = asyncHandler(async(req,res)=>{
  const booking = await Booking.findById(req.params.bookingId).populate('zoneId','city zoneName minOrderValue doorstepFee timeSlots activeDays');
  if(!booking) throw new ApiError(404,'Booking not found');
  const isOwner = booking.customerId.toString() === req.user._id.toString();
  if(!isOwner && req.user.role !== 'admin'){
    throw new ApiError(403,'You can not view this booking');
  }
  return res.status(200).json(new ApiResponse(200, booking, 'Booking details fetched successfully'));
});

export const rescheduleOrCancelBooking = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  const { action, newSlotDate, newSlotWindow } = req.body;

  const booking = await Booking.findOne({ _id: bookingId, customerId: req.user._id }).populate('zoneId');
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (['Picked Up', 'Completed', 'Cancelled'].includes(booking.status)) {
    throw new ApiError(400, `Cannot modify booking in ${booking.status} state`);
  }

  const slotConfig = booking.zoneId?.timeSlots?.find((s) => s.window === booking.slotWindow);
  const startHour = slotConfig?.startHour ?? 10;
  const slotStart = new Date(booking.slotDate);
  slotStart.setUTCHours(startHour, 0, 0, 0);
  const istSlotStartMs = slotStart.getTime() - 330 * 60 * 1000;
  const twoHoursBeforeMs = istSlotStartMs - 2 * 60 * 60 * 1000;


  if(booking.status !== 'Reschedule Required' && Date.now() > twoHoursBeforeMs){
    throw new ApiError(400,'Reschedule or cancellation is not allowed before 2 hours of the slot');
  }
  if (action === 'cancel') {
    booking.status = 'Cancelled';
  } 
  else if(action === 'reschedule'){
    if(!newSlotDate || !newSlotWindow){
      throw new ApiError(400,'New Slot Date and New Slot Window Required');
    }
    const zone = booking.zoneId;
    if(!zone) throw new ApiError(404,'Zone is not available');
    if(zone.isPaused) throw new ApiError(400,'Zone is temporarily unavailable');
    
    const parsedNewDate = new Date(newSlotDate);
    if(Number.isNaN(parsedNewDate.getTime())){
      throw new ApiError(400,'Invalid Date Format - YYYY-MM_DD');
    }

    const newDayName = WEEKDAYS[parsedNewDate.getUTCDay()];
    if(!zone.activeDays.includes(newDayName)){
      throw new ApiError(400,`Pickups in ${zone.zoneName} are only available on: ${zone.activeDays.join(',')}`);
    }

    const newSlotConfig = zone.timeSlots.find((s) => s.window === newSlotWindow);
    if(!newSlotConfig){
      throw new ApiError(400,'Invalid Time Slot');
    }
    const newSlotStart = new Date(parsedNewDate);
    newSlotStart.setUTCHours(newSlotConfig.startHour,0,0,0);
    const newIstStartMs = newSlotStart.getTime() - 330 * 60 * 1000;
    if(Date.now() > newIstStartMs - 2 * 60 * 60 * 1000){
      throw new ApiError(400,'Cannot reschedulte to a past slot or within 2 hours of slot start');
    }

    const startOfDay = new Date(parsedNewDate);
    startOfDay.setUTCHours(0,0,0,0);
    const endOfDay = new Date(parsedNewDate);
    endOfDay.setUTCHours(23,59,59,999);
    const slotBookings = await Booking.countDocuments({
      _id : {$ne : booking._id},
      zoneId : zone._id,
      slotDate: {$gte: startOfDay, $lte : endOfDay},
      slotWindow :  newSlotWindow,
      status: {$nin: ['Cancelled']},
    });

    if(slotBookings >= newSlotConfig.maxCapacity){
      throw new ApiError(409,'Selected time slot is full. Please choose another time slot');
    }

    booking.slotDate = parsedNewDate;
    booking.slotWindow = newSlotWindow;
    booking.partnerId = null;
    booking.status = 'Pending Verification';
  }
  else {
  throw new ApiError(400, 'Invalid action. Use cancel or reschedule.');
}

  await booking.save();
  res.status(200).json(new ApiResponse(200, booking, `Booking ${action}led successfully`));
});

export const getDigitalReceipt = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const isOwner = booking.customerId.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to view this receipt');
  }
  if (booking.status !== 'Completed') {
    throw new ApiError(400, 'Digital receipt is available only after Admin verification and completion');
  }

  res.status(200).json(new ApiResponse(200, buildDigitalReceipt(booking), 'Digital receipt fetched'));
});
