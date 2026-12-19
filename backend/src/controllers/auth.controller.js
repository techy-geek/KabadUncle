import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getFirebaseAdmin } from '../config/firebase.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function signTokens(user) {
  const accessToken = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiresIn }
  );
  const refreshToken = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    env.jwt.refreshSecret,
    { expiresIn: env.jwt.refreshExpiresIn }
  );
  return { accessToken, refreshToken };
}

export const firebaseLogin = asyncHandler(async (req, res) => {
  const { idToken, name, preferredLanguage } = req.body;
  if (!idToken) {
    throw new ApiError(400, 'Firebase idToken is required');
  }

  const firebaseAdmin = getFirebaseAdmin();
  if (!firebaseAdmin) {
    throw new ApiError(503, 'Firebase Admin is not configured on server');
  }

  const decoded = await firebaseAdmin.auth().verifyIdToken(idToken);
  const { uid, phone_number: phone, email, name: firebaseName } = decoded;

  let user = await User.findOne({ firebaseUid: uid });
  if (!user && phone) {
    user = await User.findOne({ phone });
  }
  if (!user && email) {
    user = await User.findOne({ email });
  }

  if (!user) {
    user = await User.create({
      firebaseUid: uid,
      name: name || firebaseName || 'Scrapwale User',
      phone: phone || undefined,
      email: email || undefined,
      preferredLanguage: preferredLanguage || 'en',
      role: 'customer',
    });
  } else if (!user.firebaseUid) {
    user.firebaseUid = uid;
  }

  if (user.isBlocked) {
    throw new ApiError(403, 'Account is blocked');
  }

  const tokens = signTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  res.status(200).json(
    new ApiResponse(200, {
      user: {
        _id: user._id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        preferredLanguage: user.preferredLanguage,
        addresses: user.addresses,
      },
      ...tokens,
    }, 'Authenticated successfully')
  );
});

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new ApiError(400, 'Refresh token is required');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, env.jwt.refreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.sub).select('+refreshToken');
  if (!user || user.refreshToken !== refreshToken) {
    throw new ApiError(401, 'Refresh token mismatch');
  }

  const tokens = signTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  res.status(200).json(new ApiResponse(200, tokens, 'Token refreshed'));
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, req.user, 'Profile fetched'));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, preferredLanguage, addresses } = req.body;
  if (name) req.user.name = name;
  if (preferredLanguage) req.user.preferredLanguage = preferredLanguage;
  if (Array.isArray(addresses)) req.user.addresses = addresses;

  await req.user.save();
  res.status(200).json(new ApiResponse(200, req.user, 'Profile updated'));
});

