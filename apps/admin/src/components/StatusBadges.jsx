import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { AVAILABILITY } from '../../../../shared/constants/availability.js';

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

export function OrderStatusBadge({ status }) {
  const map = {
    NEW: { label: 'New Order', cls: 'badge-limited' },
    ACCEPTED: { label: 'Accepted', cls: 'badge-gold' },
    PREPARING: { label: 'Preparing', cls: 'badge-burgundy' },
    READY: { label: 'Ready to Serve', cls: 'badge-available' },
    SERVED: { label: 'Served', cls: 'badge-available' },
    CANCELLED: { label: 'Cancelled', cls: 'badge-unavailable' },
  };
  const cfg = map[status] || { label: status, cls: 'badge-gold' };
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>;
}

export function PaymentStatusBadge({ status }) {
  const isPaid = status === 'PAID';
  return (
    <span className={`badge ${isPaid ? 'badge-available' : 'badge-limited'}`}>
      {isPaid ? 'PAID' : 'PENDING'}
    </span>
  );
}
