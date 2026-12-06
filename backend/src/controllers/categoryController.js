import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';
import { slugify } from '../utils/orderCode.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  const productCounts = await Product.aggregate([
    {
      $group: {
        _id: '$categoryId',
        total: { $sum: 1 },
        available: {
          $sum: {
            $cond: [{ $ne: ['$availability', 'UNAVAILABLE'] }, 1, 0],
          },
        },
      },
    },
  ]);

  const countMap = new Map(productCounts.map((c) => [String(c._id), c]));
  const enriched = categories.map((cat) => {
    const counts = countMap.get(String(cat._id)) || { total: 0, available: 0 };
    return {
      ...cat,
      productCount: counts.total,
      availableCount: counts.available,
    };
  });

  return sendSuccess(res, enriched);
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name, sortOrder } = req.body || {};
  const cleaned = String(name || '').trim();
  if (!cleaned) {
    return sendError(res, 'Category name is required.', 400);
  }

  const slug = slugify(cleaned);
  const exists = await Category.findOne({ $or: [{ name: cleaned }, { slug }] });
  if (exists) {
    return sendError(res, 'A category with this name already exists.', 409);
  }

  const count = await Category.countDocuments();
  const category = await Category.create({
    name: cleaned,
    slug,
    sortOrder: Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : count + 1,
  });

  emitRealtimeEvent('categories:updated', { action: 'created', category });
  emitRealtimeEvent('menu:updated', { reason: 'category_created' });

  return sendSuccess(res, category, 'Category created.', 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, sortOrder, isActive } = req.body || {};

  const category = await Category.findById(id);
  if (!category) {
    return sendError(res, 'Category not found.', 404);
  }

  if (name !== undefined) {
    const cleaned = String(name).trim();
    if (!cleaned) return sendError(res, 'Category name cannot be empty.', 400);
    const slug = slugify(cleaned);
    const dup = await Category.findOne({
      _id: { $ne: id },
      $or: [{ name: cleaned }, { slug }],
    });
    if (dup) {
      return sendError(res, 'Another category already uses this name.', 409);
    }
    category.name = cleaned;
    category.slug = slug;
  }

  if (sortOrder !== undefined && Number.isFinite(Number(sortOrder))) {
    category.sortOrder = Number(sortOrder);
  }
  if (isActive !== undefined) {
    category.isActive = Boolean(isActive);
  }

  await category.save();
  emitRealtimeEvent('categories:updated', { action: 'updated', category });
  emitRealtimeEvent('menu:updated', { reason: 'category_updated' });

  return sendSuccess(res, category, 'Category updated.');
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await Category.findById(id);
  if (!category) {
    return sendError(res, 'Category not found.', 404);
  }

  const productCount = await Product.countDocuments({ categoryId: id });
  if (productCount > 0) {
    return sendError(
      res,
      `Cannot delete "${category.name}" while ${productCount} product(s) still belong to it.`,
      409
    );
  }

  await category.deleteOne();
  emitRealtimeEvent('categories:updated', { action: 'deleted', categoryId: id });
  emitRealtimeEvent('menu:updated', { reason: 'category_deleted' });

  return sendSuccess(res, { deletedId: id }, 'Category deleted.');
});
