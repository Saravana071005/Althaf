import mongoose from 'mongoose';
import {
  TABLE_CAPACITY,
  TABLE_OCCUPANCY,
} from '../constants/tables.js';

const tableSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 6,
    },
    capacity: {
      type: Number,
      default: TABLE_CAPACITY,
    },
    occupancyStatus: {
      type: String,
      enum: Object.values(TABLE_OCCUPANCY),
      default: TABLE_OCCUPANCY.AVAILABLE,
    },
    qrPath: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

export const Table = mongoose.models.Table || mongoose.model('Table', tableSchema);
