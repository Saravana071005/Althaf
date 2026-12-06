export const ORDER_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  SERVED: 'SERVED',
  CANCELLED: 'CANCELLED',
};

export const NORMAL_ORDER_STATUSES = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.SERVED,
];

export const ORDER_STATUS_LIST = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.SERVED,
  ORDER_STATUS.CANCELLED,
];

export const ORDER_PROGRESS_STEPS = [
  ORDER_STATUS.ACCEPTED,
  ORDER_STATUS.SERVED,
];

export const ORDER_STATUS_LABELS = {
  PENDING: 'Payment Pending',
  ACCEPTED: 'Accepted',
  SERVED: 'Served',
  CANCELLED: 'Cancelled',
};

/**
 * Maps legacy NEW / PREPARING / READY statuses safely onto the simplified workflow
 * without deleting or invalidating historical order documents.
 */
export function normalizeOrderStatus(status, paymentStatus) {
  if (status === ORDER_STATUS.CANCELLED) return ORDER_STATUS.CANCELLED;
  if (status === ORDER_STATUS.SERVED) return ORDER_STATUS.SERVED;
  if (status === ORDER_STATUS.ACCEPTED) {
    return paymentStatus === 'PAID' ? ORDER_STATUS.ACCEPTED : ORDER_STATUS.PENDING;
  }
  if (status === ORDER_STATUS.PENDING) {
    return paymentStatus === 'PAID' ? ORDER_STATUS.ACCEPTED : ORDER_STATUS.PENDING;
  }
  if (status === 'NEW' || status === 'PREPARING' || status === 'READY') {
    return paymentStatus === 'PAID' ? ORDER_STATUS.ACCEPTED : ORDER_STATUS.PENDING;
  }
  return paymentStatus === 'PAID' ? ORDER_STATUS.ACCEPTED : ORDER_STATUS.PENDING;
}
