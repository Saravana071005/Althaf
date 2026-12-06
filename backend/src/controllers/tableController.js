import mongoose from 'mongoose';
import { Table } from '../models/Table.js';
import { Order } from '../models/Order.js';
import { ORDER_STATUS } from '../constants/orderStatus.js';
import { PAYMENT_STATUS } from '../constants/payment.js';
import { TABLE_OCCUPANCY } from '../constants/tables.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import { sanitizeOrderForResponse } from './orderController.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';

function enrichTableRecord(table, rawTableOrders) {
  const tableOrders = rawTableOrders.map(sanitizeOrderForResponse);
  const activeOrders = tableOrders.filter(
    (o) =>
      o.orderStatus !== ORDER_STATUS.CANCELLED &&
      (o.orderStatus !== ORDER_STATUS.SERVED || o.paymentStatus === PAYMENT_STATUS.PENDING)
  );

  const totalActiveAmount = activeOrders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);
  const pendingPaymentAmount = activeOrders
    .filter((o) => o.paymentStatus === PAYMENT_STATUS.PENDING)
    .reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  let effectiveStatus = table.occupancyStatus;
  if (activeOrders.length > 0) {
    effectiveStatus = TABLE_OCCUPANCY.HAS_ACTIVE_ORDER;
  } else if (effectiveStatus === TABLE_OCCUPANCY.HAS_ACTIVE_ORDER) {
    effectiveStatus = TABLE_OCCUPANCY.AVAILABLE;
  }

  return {
    ...table,
    effectiveStatus,
    activeOrders,
    allOrders: tableOrders,
    totalActiveAmount,
    pendingPaymentAmount,
  };
}

export const listTables = asyncHandler(async (req, res) => {
  const [tables, orders] = await Promise.all([
    Table.find().sort({ tableNumber: 1 }).lean(),
    Order.find().select('-cancellationTokenHash').sort({ createdAt: -1 }).lean(),
  ]);

  const enriched = tables.map((table) => {
    const tableOrders = orders.filter((o) => o.tableNumber === table.tableNumber);
    return enrichTableRecord(table, tableOrders);
  });

  return sendSuccess(res, enriched);
});

export const getTableById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id)
    ? { _id: id }
    : { tableNumber: Number(id) };

  const table = await Table.findOne(query).lean();
  if (!table) {
    return sendError(res, 'Table not found.', 404);
  }

  const orders = await Order.find({ tableNumber: table.tableNumber })
    .select('-cancellationTokenHash')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, enrichTableRecord(table, orders));
});

export const updateTableOccupancy = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { occupancyStatus } = req.body || {};

  if (![TABLE_OCCUPANCY.AVAILABLE, TABLE_OCCUPANCY.OCCUPIED].includes(occupancyStatus)) {
    return sendError(res, 'Manual occupancyStatus must be AVAILABLE or OCCUPIED.', 400);
  }

  const query = mongoose.isValidObjectId(id)
    ? { _id: id }
    : { tableNumber: Number(id) };

  const table = await Table.findOneAndUpdate(
    query,
    { $set: { occupancyStatus } },
    { new: true }
  ).lean();

  if (!table) {
    return sendError(res, 'Table not found.', 404);
  }

  emitRealtimeEvent('table:updated', { tableNumber: table.tableNumber });
  return sendSuccess(res, table, 'Table occupancy updated.');
});
