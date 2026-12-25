import { AdminQRCode } from '../models/AdminQRCode.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { uploadImageBuffer } from '../services/storage.service.js';

export const listQRCodes = asyncHandler(async (_req, res) => {
  const qrs = await AdminQRCode.find().sort({ createdAt: -1 });
  res.status(200).json(new ApiResponse(200, qrs, 'Admin QR codes fetched'));
});

export const createQRCode = asyncHandler(async (req, res) => {
  const {label,upiId} = req.body;
  if(!label || !upiId) throw new ApiError(400,'label and upiId are required');
  const isActive = req.body.isActive !== false || req.body.isActive !== 'false';
  let qrImageUrl = req.body.qrImageUrl;
  if(req.file){
    qrImageUrl = await uploadImageBuffer(req.file.buffer,'kabaduncle/qr-codes');
  } 
  if(!qrImageUrl) throw new ApiError(400,'QR Code image file is required');
  if(isActive){
    const activeCount = await AdminQRCode.countDocuments({isActive:true})
    if(activeCount>=3) throw new ApiError(400,'Maximum 3 active admin QR Codes allowed');
  }
  const qr = await AdminQRCode.create({label,upiId,qrImageUrl,isActive});
  res.status(201).json(new ApiResponse(201,qr,'Admin QR code created'));
});

export const toggleQRCode = asyncHandler(async (req, res) => {
  const qr = await AdminQRCode.findById(req.params.qrId);
  if (!qr) throw new ApiError(404, 'QR code not found');

  if (!qr.isActive) {
    const activeCount = await AdminQRCode.countDocuments({ isActive: true });
    if (activeCount >= 3) {
      throw new ApiError(400, 'Maximum 3 active Admin QR codes allowed');
    }
  }

  qr.isActive = !qr.isActive;
  await qr.save();
  res.status(200).json(new ApiResponse(200, qr, 'QR code status toggled'));
});
