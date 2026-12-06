import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Setting } from '../models/Setting.js';
import { AVAILABILITY } from '../../../shared/constants/availability.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getPublicAvailability = asyncHandler(async (req, res) => {
  const [products, categories, settings] = await Promise.all([
    Product.find({ isVisible: true })
      .populate('categoryId', 'name slug sortOrder')
      .sort({ createdAt: -1 })
      .lean(),
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    Setting.findOne({ key: 'restaurant' }).lean(),
  ]);

  const summary = {
    total: products.length,
    available: products.filter((p) => p.availability === AVAILABILITY.AVAILABLE).length,
    limited: products.filter((p) => p.availability === AVAILABILITY.LIMITED).length,
    unavailable: products.filter((p) => p.availability === AVAILABILITY.UNAVAILABLE).length,
  };

  return sendSuccess(res, {
    products,
    categories,
    summary,
    restaurant: settings || {},
  });
});
