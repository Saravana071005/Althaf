import { Setting } from '../models/Setting.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from '../services/cloudinaryService.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getSettings = asyncHandler(async (req, res) => {
  let settings = await Setting.findOne({ key: 'restaurant' }).lean();
  if (!settings) {
    settings = await Setting.create({ key: 'restaurant' });
  }
  return sendSuccess(res, settings);
});

export const updateSettings = asyncHandler(async (req, res) => {
  let settings = await Setting.findOne({ key: 'restaurant' });
  if (!settings) {
    settings = new Setting({ key: 'restaurant' });
  }

  const fields = [
    'restaurantName',
    'tagline',
    'address',
    'phone',
    'openingHours',
    'upiId',
    'upiMerchantName',
    'orderingAppUrl',
  ];

  for (const field of fields) {
    if (req.body?.[field] !== undefined) {
      settings[field] = String(req.body[field]).trim();
    }
  }

  if (req.body?.serviceRadiusKm !== undefined) {
    const km = Number(req.body.serviceRadiusKm);
    if (Number.isFinite(km) && km > 0) {
      settings.serviceRadiusKm = km;
    }
  }

  if (req.body?.clearUpiQr === 'true' || req.body?.clearUpiQr === true) {
    if (settings.upiQrPublicId) {
      await deleteCloudinaryAsset(settings.upiQrPublicId);
    }
    settings.upiQrImageUrl = '';
    settings.upiQrPublicId = '';
  }

  if (req.file) {
    const prevId = settings.upiQrPublicId;
    const uploaded = await uploadImageBuffer(req.file.buffer, 'altaf-food-court/upi');
    settings.upiQrImageUrl = uploaded.imageUrl;
    settings.upiQrPublicId = uploaded.cloudinaryPublicId;
    if (prevId && prevId !== uploaded.cloudinaryPublicId) {
      await deleteCloudinaryAsset(prevId);
    }
  }

  await settings.save();
  emitRealtimeEvent('settings:updated', { settings: settings.toObject() });

  return sendSuccess(res, settings, 'Settings saved.');
});
