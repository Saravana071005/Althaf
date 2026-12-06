import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Table } from '../models/Table.js';
import { AVAILABILITY } from '../constants/availability.js';
import { ORDER_STATUS, ORDER_STATUS_LIST } from '../constants/orderStatus.js';
import { PAYMENT_METHODS, PAYMENT_STATUS } from '../constants/payment.js';
import { TABLE_COUNT, TABLE_OCCUPANCY } from '../constants/tables.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';
import { generateUniqueOrderCode } from '../utils/orderCode.js';

export async function refreshTableOccupancy(tableNumber) {
  const activeOrdersExist = await Order.exists({
    tableNumber,
    orderStatus: { $ne: ORDER_STATUS.CANCELLED },
    $or: [
      { orderStatus: { $ne: ORDER_STATUS.SERVED } },
      { paymentStatus: PAYMENT_STATUS.PENDING },
    ],
  });

  if (activeOrdersExist) {
    await Table.updateOne(
      { tableNumber },
      { $set: { occupancyStatus: TABLE_OCCUPANCY.HAS_ACTIVE_ORDER } }
    );
  } else {
    await Table.updateOne(
      { tableNumber, occupancyStatus: TABLE_OCCUPANCY.HAS_ACTIVE_ORDER },
      { $set: { occupancyStatus: TABLE_OCCUPANCY.AVAILABLE } }
    );
  }
}

export const createOrder = asyncHandler(async (req, res) => {
  const { tableNumber, items, paymentMethod, customerNote } = req.body || {};

  const parsedTable = Number(tableNumber);
  if (!Number.isInteger(parsedTable) || parsedTable < 1 || parsedTable > TABLE_COUNT) {
    return sendError(res, `Valid dine-in tableNumber (1 to ${TABLE_COUNT}) is required.`, 400);
  }

  const tableExists = await Table.exists({ tableNumber: parsedTable });
  if (!tableExists) {
    return sendError(res, 'Scanned dining table record was not found.', 400);
  }

  if (![PAYMENT_METHODS.CASH, PAYMENT_METHODS.UPI].includes(paymentMethod)) {
    return sendError(res, 'Only CASH or UPI dine-in payment methods are supported.', 400);
  }

  if (!Array.isArray(items) || items.length === 0) {
    return sendError(res, 'Order must contain at least one menu item.', 400);
  }

  // Re-validate every product directly from MongoDB to enforce Admin availability & latest prices
  const snapshotItems = [];
  for (const entry of items) {
    const qty = Number(entry.quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return sendError(res, 'Each item quantity must be a positive integer.', 400);
    }

    const ref = entry.product || entry._id || entry.productId;
    const query = mongoose.isValidObjectId(ref) ? { _id: ref } : { productId: String(ref || '') };
    const product = await Product.findOne(query).populate('categoryId', 'name').lean();

    if (!product || !product.isVisible) {
      return sendError(res, 'One of the selected menu items is no longer available.', 400);
    }

    if (product.availability === AVAILABILITY.UNAVAILABLE) {
      return sendError(
        res,
        `"${product.productName}" is currently UNAVAILABLE and cannot be ordered.`,
        409
      );
    }

    const unitPrice = Number(product.price);
    snapshotItems.push({
      product: product._id,
      productId: product.productId,
      productName: product.productName,
      categoryName: product.categoryId?.name || '',
      unitPrice,
      quantity: qty,
      lineTotal: unitPrice * qty,
    });
  }

  const totalAmount = snapshotItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const orderCode = await generateUniqueOrderCode(Order);

  const created = await Order.create({
    orderCode,
    tableNumber: parsedTable,
    items: snapshotItems,
    totalAmount,
    paymentMethod,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.NEW,
    customerNote: String(customerNote || '').trim(),
  });

  await refreshTableOccupancy(parsedTable);

  const orderObj = created.toObject();
  emitRealtimeEvent('order:created', { order: orderObj });
  emitRealtimeEvent('table:updated', { tableNumber: parsedTable });

  return sendSuccess(res, orderObj, 'Dine-in order placed successfully.', 201);
});

export const listOrders = asyncHandler(async (req, res) => {
  const { status, tableNumber, search } = req.query;
  const filter = {};

  if (status && ORDER_STATUS_LIST.includes(status)) {
    filter.orderStatus = status;
  }
  if (tableNumber && Number.isInteger(Number(tableNumber))) {
    filter.tableNumber = Number(tableNumber);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    filter.$or = [{ orderCode: regex }, { 'items.productName': regex }];
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, orders);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const decoded = decodeURIComponent(id);
  const normalizedCode = decoded.startsWith('#') ? decoded : `#${decoded}`;

  const query = mongoose.isValidObjectId(decoded)
    ? { _id: decoded }
    : { orderCode: normalizedCode };

  const order = await Order.findOne(query).lean();
  if (!order) {
    return sendError(res, 'Order not found.', 404);
  }
  return sendSuccess(res, order);
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { orderStatus } = req.body || {};

  if (!ORDER_STATUS_LIST.includes(orderStatus)) {
    return sendError(res, 'Invalid orderStatus provided.', 400);
  }

  const query = mongoose.isValidObjectId(id) ? { _id: id } : { orderCode: decodeURIComponent(id) };
  const order = await Order.findOneAndUpdate(
    query,
    { $set: { orderStatus } },
    { new: true }
  ).lean();

  if (!order) {
    return sendError(res, 'Order not found.', 404);
  }

  await refreshTableOccupancy(order.tableNumber);

  emitRealtimeEvent('order:updated', { order });
  emitRealtimeEvent('table:updated', { tableNumber: order.tableNumber });

  return sendSuccess(res, order, `Order ${order.orderCode} updated to ${orderStatus}.`);
});
