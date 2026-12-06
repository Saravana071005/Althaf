import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { AVAILABILITY } from '../../../../shared/constants/availability.js';
import { normalizeOrderStatus, ORDER_STATUS } from '../../../../shared/constants/orderStatus.js';

export function AvailabilityBadge({ availability }) {
  if (availability === AVAILABILITY.UNAVAILABLE) {
    return (
      <span className="badge badge-unavailable">
        <XCircle size={12} /> Unavailable
      </span>
    );
  }
  if (availability === AVAILABILITY.LIMITED) {
    return (
      <span className="badge badge-limited">
        <AlertTriangle size={12} /> Limited Stock
      </span>
    );
  }
  return (
    <span className="badge badge-available">
      <CheckCircle2 size={12} /> Available
    </span>
  );
}

export function DietIndicator({ isVeg = false }) {
  return (
    <span
      className={`diet-dot ${isVeg ? 'diet-dot--veg' : 'diet-dot--nonveg'}`}
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    />
  );
}

export function OrderStatusBadge({ status, paymentStatus }) {
  const normalized = paymentStatus
    ? normalizeOrderStatus(status, paymentStatus)
    : normalizeOrderStatus(status, status === ORDER_STATUS.ACCEPTED ? 'PAID' : 'PENDING');

  if (normalized === ORDER_STATUS.PENDING) {
    return <span className="badge badge-unavailable">NOT PAID</span>;
  }
  if (normalized === ORDER_STATUS.ACCEPTED) {
    return <span className="badge badge-gold">ACCEPTED</span>;
  }
  if (normalized === ORDER_STATUS.SERVED) {
    return <span className="badge badge-available">SERVED</span>;
  }
  if (normalized === ORDER_STATUS.CANCELLED) {
    return <span className="badge badge-unavailable">CANCELLED</span>;
  }
  return null;
}

export function PaymentStatusBadge({ status }) {
  const isPaid = status === 'PAID';
  return (
    <span className={`badge ${isPaid ? 'badge-available' : 'badge-unavailable'}`}>
      {isPaid ? 'PAID' : 'NOT PAID'}
    </span>
  );
}
