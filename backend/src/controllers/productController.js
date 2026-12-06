import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { AVAILABILITY_LIST } from '../../../shared/constants/availability.js';
import { deleteCloudinaryAsset, uploadImageBuffer } from '../services/cloudinaryService.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';

async function generateNextProductId() {
  const count = await Product.countDocuments();
  let index = count + 101;
  while (await Product.exists({ productId: `AFC-${index}` })) {
    index += 1;
  }
  return `AFC-${index}`;
}

export const listProducts = asyncHandler(async (req, res) => {
  const { includeHidden, search, categoryId, availability, sort } = req.query;
  const filter = {};

  if (includeHidden !== 'true') {
    filter.isVisible = true;
  }
  if (categoryId && mongoose.isValidObjectId(categoryId)) {
    filter.categoryId = categoryId;
  }
  if (availability && AVAILABILITY_LIST.includes(availability)) {
    filter.availability = availability;
  }
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ productName: regex }, { description: regex }, { productId: regex }];
  }

  let sortStage = { createdAt: -1 };
  switch (sort) {
    case 'price_asc':
      sortStage = { price: 1 };
      break;
    case 'price_desc':
      sortStage = { price: -1 };
      break;
    case 'name_asc':
      sortStage = { productName: 1 };
      break;
    case 'oldest':
      sortStage = { createdAt: 1 };
      break;
    default:
      sortStage = { createdAt: -1 };
  }

  const products = await Product.find(filter)
    .populate('categoryId', 'name slug sortOrder')
    .sort(sortStage)
    .lean();

  return sendSuccess(res, products);
});

export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { productId: id };
  const product = await Product.findOne(query).populate('categoryId', 'name slug').lean();

  if (!product) {
    return sendError(res, 'Product not found.', 404);
  }
  return sendSuccess(res, product);
});

export const createProduct = asyncHandler(async (req, res) => {
  const { productName, description, categoryId, price, availability, isVisible, isVeg, imageUrl } =
    req.body || {};

  if (!String(productName || '').trim()) {
    return sendError(res, 'Product name is required.', 400);
  }
  if (!String(description || '').trim()) {
    return sendError(res, 'Product description is required.', 400);
  }
  if (!categoryId || !mongoose.isValidObjectId(categoryId)) {
    return sendError(res, 'Valid categoryId is required.', 400);
  }

  const category = await Category.findById(categoryId);
  if (!category) {
    return sendError(res, 'Selected category does not exist.', 404);
  }

  const parsedPrice = Number(price);
  if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
    return sendError(res, 'Price must be a positive number in INR.', 400);
  }

  let finalImageUrl = String(imageUrl || '').trim() || '/assets/food/fried-rice.svg';
  let cloudinaryPublicId = '';

  if (req.file) {
    const uploaded = await uploadImageBuffer(req.file.buffer, 'altaf-food-court/products');
    finalImageUrl = uploaded.imageUrl;
    cloudinaryPublicId = uploaded.cloudinaryPublicId;
  }

  const productId = await generateNextProductId();
  const product = await Product.create({
    productId,
    productName: String(productName).trim(),
    description: String(description).trim(),
    categoryId: category._id,
    price: parsedPrice,
    imageUrl: finalImageUrl,
    cloudinaryPublicId,
    availability: AVAILABILITY_LIST.includes(availability) ? availability : 'AVAILABLE',
    isVisible: isVisible === undefined ? true : isVisible === 'true' || isVisible === true,
    isVeg: isVeg === 'true' || isVeg === true,
  });

  const populated = await Product.findById(product._id)
    .populate('categoryId', 'name slug sortOrder')
    .lean();

  emitRealtimeEvent('menu:updated', { action: 'created', product: populated });
  return sendSuccess(res, populated, 'Product created.', 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { productId: id };
  const product = await Product.findOne(query);

  if (!product) {
    return sendError(res, 'Product not found.', 404);
  }

  const { productName, description, categoryId, price, availability, isVisible, isVeg, imageUrl } =
    req.body || {};

  if (productName !== undefined) {
    if (!String(productName).trim()) return sendError(res, 'Product name cannot be empty.', 400);
    product.productName = String(productName).trim();
  }
  if (description !== undefined) {
    if (!String(description).trim()) return sendError(res, 'Description cannot be empty.', 400);
    product.description = String(description).trim();
  }
  if (categoryId !== undefined) {
    if (!mongoose.isValidObjectId(categoryId)) return sendError(res, 'Invalid categoryId.', 400);
    const cat = await Category.findById(categoryId);
    if (!cat) return sendError(res, 'Category not found.', 404);
    product.categoryId = cat._id;
  }
  if (price !== undefined) {
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      return sendError(res, 'Price must be greater than 0.', 400);
    }
    product.price = parsedPrice;
  }
  if (availability !== undefined) {
    if (!AVAILABILITY_LIST.includes(availability)) {
      return sendError(res, 'Availability must be AVAILABLE, UNAVAILABLE, or LIMITED.', 400);
    }
    product.availability = availability;
  }
  if (isVisible !== undefined) {
    product.isVisible = isVisible === 'true' || isVisible === true;
  }
  if (isVeg !== undefined) {
    product.isVeg = isVeg === 'true' || isVeg === true;
  }

  if (req.file) {
    const previousPublicId = product.cloudinaryPublicId;
    const uploaded = await uploadImageBuffer(req.file.buffer, 'altaf-food-court/products');
    product.imageUrl = uploaded.imageUrl;
    product.cloudinaryPublicId = uploaded.cloudinaryPublicId;
    if (previousPublicId && previousPublicId !== uploaded.cloudinaryPublicId) {
      await deleteCloudinaryAsset(previousPublicId);
    }
  } else if (imageUrl !== undefined && String(imageUrl).trim()) {
    product.imageUrl = String(imageUrl).trim();
  }

  await product.save();
  const populated = await Product.findById(product._id)
    .populate('categoryId', 'name slug sortOrder')
    .lean();

  emitRealtimeEvent('menu:updated', { action: 'updated', product: populated });
  return sendSuccess(res, populated, 'Product updated across ecosystem.');
});

export const updateProductAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { availability } = req.body || {};

  if (!AVAILABILITY_LIST.includes(availability)) {
    return sendError(res, 'Availability must be AVAILABLE, UNAVAILABLE, or LIMITED.', 400);
  }

  const query = mongoose.isValidObjectId(id) ? { _id: id } : { productId: id };
  const product = await Product.findOneAndUpdate(
    query,
    { $set: { availability } },
    { new: true }
  )
    .populate('categoryId', 'name slug sortOrder')
    .lean();

  if (!product) {
    return sendError(res, 'Product not found.', 404);
  }

  emitRealtimeEvent('menu:updated', { action: 'availability_changed', product });
  return sendSuccess(res, product, `Availability updated to ${availability}.`);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { productId: id };
  const product = await Product.findOne(query);

  if (!product) {
    return sendError(res, 'Product not found.', 404);
  }

  const publicId = product.cloudinaryPublicId;
  await product.deleteOne();
  if (publicId) {
    await deleteCloudinaryAsset(publicId);
  }

  emitRealtimeEvent('menu:updated', { action: 'deleted', productId: id });
  return sendSuccess(res, { deletedId: id }, 'Product deleted.');
});
