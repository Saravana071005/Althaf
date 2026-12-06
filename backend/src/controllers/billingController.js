import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { ORDER_STATUS } from '../../../shared/constants/orderStatus.js';
import { PAYMENT_METHODS, PAYMENT_STATUS } from '../../../shared/constants/payment.js';
import { emitRealtimeEvent } from '../services/socketService.js';
import { refreshTableOccupancy } from './orderController.js';
import { asyncHandler, sendError, sendSuccess } from '../utils/apiResponse.js';

export const getBilling = asyncHandler(async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 }).lean();

  const nonCancelled = orders.filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED);
  const pendingCashTotal = nonCancelled
    .filter((o) => o.paymentStatus === PAYMENT_STATUS.PENDING && o.paymentMethod === PAYMENT_METHODS.CASH)
    .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

  const pendingUpiTotal = nonCancelled
    .filter((o) => o.paymentStatus === PAYMENT_STATUS.PENDING && o.paymentMethod === PAYMENT_METHODS.UPI)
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
  const { orderId } = req.params;
  const decoded = decodeURIComponent(orderId);
  const query = mongoose.isValidObjectId(decoded)
    ? { _id: decoded }
    : { orderCode: decoded.startsWith('#') ? decoded : `#${decoded}` };

  const order = await Order.findOne(query);
  if (!order) {
    return sendError(res, 'Order not found.', 404);
  }
  if (order.orderStatus === ORDER_STATUS.CANCELLED) {
    return sendError(res, 'Cancelled orders cannot be marked as paid.', 400);
  }

  order.paymentStatus = PAYMENT_STATUS.PAID;
  order.paidAt = new Date();
  await order.save();

  await refreshTableOccupancy(order.tableNumber);

  const updated = order.toObject();
  emitRealtimeEvent('order:updated', { order: updated });
  emitRealtimeEvent('table:updated', { tableNumber: order.tableNumber });

  return sendSuccess(res, updated, `Payment confirmed for ${updated.orderCode}.`);
});
