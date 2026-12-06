import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Table } from '../models/Table.js';
import { AVAILABILITY } from '../constants/availability.js';
import {
  normalizeOrderStatus,
  ORDER_STATUS,
  ORDER_STATUS_LIST,
} from '../constants/orderStatus.js';
import { PAYMENT_METHODS, PAYMENT_STATUS } from '../constants/payment.js';
import { TABLE_COUNT, TABLE_OCCUPANCY } from '../constants/tables.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';
import {
  generateCancellationToken,
  hashCancellationToken,
  verifyCancellationToken,
} from '../utils/cancellationToken.js';
import { generateUniqueOrderCode } from '../utils/orderCode.js';

const ADMIN_UPDATABLE_STATUSES = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.SERVED,
  ORDER_STATUS.CANCELLED,
];

export function buildOrderLookupQuery(idParam) {
  const decoded = decodeURIComponent(String(idParam || '')).trim();
  if (!decoded) return null;
  if (mongoose.isValidObjectId(decoded)) {
    return { _id: decoded };
  }
  const normalizedCode = decoded.startsWith('#') ? decoded : `#${decoded}`;
  return { orderCode: normalizedCode };
}

export function sanitizeOrderForResponse(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.cancellationTokenHash;
  delete obj.cancellationToken;
  obj.orderStatus = normalizeOrderStatus(obj.orderStatus, obj.paymentStatus);
  return obj;
}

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
  const cancellationToken = generateCancellationToken();
  const cancellationTokenHash = hashCancellationToken(cancellationToken);

  const created = await Order.create({
    orderCode,
    tableNumber: parsedTable,
    items: snapshotItems,
    totalAmount,
    paymentMethod,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.PENDING,
    customerNote: String(customerNote || '').trim(),
    cancellationTokenHash,
  });

  await refreshTableOccupancy(parsedTable);

  const sanitizedOrder = sanitizeOrderForResponse(created);
  emitRealtimeEvent('order:created', { order: sanitizedOrder });
  emitRealtimeEvent('table:updated', { tableNumber: parsedTable });

  // Return plaintext cancellationToken once at creation; never store or broadcast it
  return sendSuccess(
    res,
    { ...sanitizedOrder, cancellationToken },
    'Dine-in order placed successfully.',
    201
  );
});

export const listOrders = asyncHandler(async (req, res) => {
  const { status, tableNumber, search } = req.query;
  const filter = {};

  if (tableNumber && Number.isInteger(Number(tableNumber))) {
    filter.tableNumber = Number(tableNumber);
  }
  if (search && String(search).trim()) {
    const q = String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(q, 'i');
    filter.$or = [{ orderCode: regex }, { 'items.productName': regex }];
  }

  const rawOrders = await Order.find(filter)
    .select('-cancellationTokenHash')
    .sort({ createdAt: -1 })
    .lean();

  let sanitized = rawOrders.map(sanitizeOrderForResponse);
  if (status && ORDER_STATUS_LIST.includes(status)) {
    sanitized = sanitized.filter((o) => o.orderStatus === status);
  }

  return sendSuccess(res, sanitized);
});

export const getOrderById = asyncHandler(async (req, res) => {
  const query = buildOrderLookupQuery(req.params.id);
  if (!query) {
    return sendError(res, 'Order identifier is required.', 400);
  }

  const order = await Order.findOne(query).select('-cancellationTokenHash').lean();
  if (!order) {
    return sendError(res, 'Order not found.', 404);
  }
  return sendSuccess(res, sanitizeOrderForResponse(order));
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus } = req.body || {};
  if (!ADMIN_UPDATABLE_STATUSES.includes(orderStatus)) {
    return sendError(
      res,
      'Invalid orderStatus. Allowed transitions are ACCEPTED, SERVED, or CANCELLED.',
      400
    );
  }

  const query = buildOrderLookupQuery(req.params.id);
  if (!query) {
    return sendError(res, 'Order identifier is required.', 400);
  }

  const order = await Order.findOne(query);
  if (!order) {
    return sendError(res, 'Order not found.', 404);
  }

  const currentStatus = normalizeOrderStatus(order.orderStatus, order.paymentStatus);

  if (currentStatus === ORDER_STATUS.CANCELLED) {
    return sendError(res, 'Cancelled orders cannot be modified.', 409);
  }

  if (currentStatus === ORDER_STATUS.SERVED) {
    return sendError(res, 'Served orders are completed and cannot change status.', 409);
  }

  if (orderStatus === ORDER_STATUS.ACCEPTED) {
    if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
      return sendError(
        res,
        'Unpaid orders cannot be accepted until payment is verified as PAID.',
        409
      );
    }
    if (currentStatus === ORDER_STATUS.ACCEPTED) {
      return sendError(res, `Order ${order.orderCode} is already ACCEPTED.`, 409);
    }
  }

  if (orderStatus === ORDER_STATUS.SERVED) {
    if (order.paymentStatus !== PAYMENT_STATUS.PAID) {
      return sendError(
        res,
        'Unpaid orders cannot be served. Verify payment as PAID first.',
        409
      );
    }
    if (currentStatus !== ORDER_STATUS.ACCEPTED) {
      return sendError(
        res,
        'Only paid orders in ACCEPTED status can be marked as SERVED.',
        409
      );
    }
  }

  order.orderStatus = orderStatus;
  if (orderStatus === ORDER_STATUS.CANCELLED) {
    order.cancelledAt = new Date();
    order.cancelledBy = 'ADMIN';
  }
  await order.save();

  await refreshTableOccupancy(order.tableNumber);

  const sanitized = sanitizeOrderForResponse(order);
  emitRealtimeEvent('order:updated', { order: sanitized });
  emitRealtimeEvent('table:updated', { tableNumber: order.tableNumber });

  return sendSuccess(res, sanitized, `Order ${sanitized.orderCode} updated to ${orderStatus}.`);
});

export const cancelOrderByCustomer = asyncHandler(async (req, res) => {
  const query = buildOrderLookupQuery(req.params.id);
  if (!query) {
    return sendError(res, 'Order identifier is required.', 400);
  }

  const submittedToken =
    req.body?.cancellationToken || req.headers['x-cancellation-token'] || '';

  const order = await Order.findOne(query).select('+cancellationTokenHash');
  if (!order) {
    return sendError(res, 'Order not found.', 404);
  }

  if (!verifyCancellationToken(submittedToken, order.cancellationTokenHash)) {
    return sendError(res, 'Valid cancellation token is required to cancel this order.', 403);
  }

  const currentStatus = normalizeOrderStatus(order.orderStatus, order.paymentStatus);

  if (currentStatus === ORDER_STATUS.CANCELLED) {
    return sendError(res, 'This order has already been cancelled.', 409);
  }

  if (currentStatus === ORDER_STATUS.SERVED) {
    return sendError(res, 'Served orders cannot be cancelled.', 409);
  }

  if (
    order.paymentStatus === PAYMENT_STATUS.PAID ||
    currentStatus === ORDER_STATUS.ACCEPTED
  ) {
    return sendError(res, 'Please contact restaurant staff to cancel this paid order.', 409);
  }

  order.orderStatus = ORDER_STATUS.CANCELLED;
  order.cancelledAt = new Date();
  order.cancelledBy = 'CUSTOMER';
  await order.save();

  await refreshTableOccupancy(order.tableNumber);

  const sanitized = sanitizeOrderForResponse(order);
  emitRealtimeEvent('order:updated', { order: sanitized });
  emitRealtimeEvent('table:updated', { tableNumber: order.tableNumber });

  return sendSuccess(res, sanitized, `Order ${sanitized.orderCode} has been cancelled.`);
});
