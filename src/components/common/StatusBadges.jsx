import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';

export function AvailabilityBadge({ stockStatus, availability }) {
  const status = stockStatus || (availability === false ? 'Unavailable' : 'Available');

  if (status === 'Unavailable' || availability === false) {
    return (
      <span className="badge badge-unavailable">
        <XCircle size={12} aria-hidden="true" />
        Unavailable
      </span>
    );
  }

  if (status === 'Limited Stock') {
    return (
      <span className="badge badge-limited">
        <AlertTriangle size={12} aria-hidden="true" />
        Limited Stock
      </span>
    );
  }

  return (
    <span className="badge badge-available">
      <CheckCircle2 size={12} aria-hidden="true" />
      Available
    </span>
  );
}

export function DietIndicator({ isVeg = false }) {
  return (
    <span
      className={`diet-dot ${isVeg ? 'diet-dot--veg' : 'diet-dot--nonveg'}`}
      title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
      aria-label={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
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
