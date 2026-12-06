import { Order } from '../models/Order.js';
import { normalizeOrderStatus, ORDER_STATUS } from '../constants/orderStatus.js';
import { PAYMENT_METHODS, PAYMENT_STATUS } from '../constants/payment.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import {
  buildOrderLookupQuery,
  refreshTableOccupancy,
  sanitizeOrderForResponse,
} from './orderController.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';

export const getBilling = asyncHandler(async (req, res) => {
  const rawOrders = await Order.find()
    .select('-cancellationTokenHash')
    .sort({ createdAt: -1 })
    .lean();
  const orders = rawOrders.map(sanitizeOrderForResponse);

  const nonCancelled = orders.filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED);
  const pendingCashTotal = nonCancelled
    .filter(
      (o) =>
        o.paymentStatus === PAYMENT_STATUS.PENDING &&
        o.paymentMethod === PAYMENT_METHODS.CASH
    )
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const pendingUpiTotal = nonCancelled
    .filter(
      (o) =>
        o.paymentStatus === PAYMENT_STATUS.PENDING &&
        o.paymentMethod === PAYMENT_METHODS.UPI
    )
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const paidTotal = nonCancelled
    .filter((o) => o.paymentStatus === PAYMENT_STATUS.PAID)
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  return sendSuccess(res, {
    orders,
    summary: {
      pendingCashTotal,
      pendingUpiTotal,
      paidTotal,
      settledCount: nonCancelled.filter((o) => o.paymentStatus === PAYMENT_STATUS.PAID).length,
    },
  });
});

export const markOrderPaymentPaid = asyncHandler(async (req, res) => {
  const query = buildOrderLookupQuery(req.params.orderId);
  if (!query) {
    return sendError(res, 'Order identifier is required.', 400);
  }

  const order = await Order.findOne(query);
  if (!order) {
    return sendError(res, 'Order not found.', 404);
  }

  const currentStatus = normalizeOrderStatus(order.orderStatus, order.paymentStatus);

  if (currentStatus === ORDER_STATUS.CANCELLED) {
    return sendError(res, 'Cancelled orders cannot be marked as paid.', 400);
  }

  if (order.paymentStatus === PAYMENT_STATUS.PAID) {
    return sendError(res, `Payment for ${order.orderCode} is already marked PAID.`, 409);
  }

  order.paymentStatus = PAYMENT_STATUS.PAID;
  order.paidAt = order.paidAt || new Date();
  if (currentStatus !== ORDER_STATUS.SERVED) {
    order.orderStatus = ORDER_STATUS.ACCEPTED;
  }
  await order.save();

  await refreshTableOccupancy(order.tableNumber);

  const updated = sanitizeOrderForResponse(order);
  emitRealtimeEvent('order:updated', { order: updated });
  emitRealtimeEvent('table:updated', { tableNumber: order.tableNumber });

  return sendSuccess(
    res,
    updated,
    `Payment confirmed for ${updated.orderCode}. Order is now ACCEPTED.`
  );
});
