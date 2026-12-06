import mongoose from 'mongoose';
import { AVAILABILITY, AVAILABILITY_LIST } from '../constants/availability.js';

const productSchema = new mongoose.Schema(
  {
    productId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
      trim: true,
    },
    availability: {
      type: String,
      enum: AVAILABILITY_LIST,
      default: AVAILABILITY.AVAILABLE,
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
    isVeg: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

productSchema.index({ productName: 'text', description: 'text' });

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
