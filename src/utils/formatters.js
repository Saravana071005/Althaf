export function formatCurrency(amount) {
  const numeric = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(numeric);
}

export function formatTableLabel(tableNumber) {
  return `Table ${String(tableNumber).padStart(2, '0')}`;
}

export function formatOrderTime(isoString) {
  if (!isoString) return 'Just now';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatOrderDateTime(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return 'Just now';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export const ORDER_STATUS_META = {
  NEW: { label: 'New', color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
  ACCEPTED: { label: 'Accepted', color: '#1d4ed8', bg: '#dbeafe', border: '#93c5fd' },
  PREPARING: { label: 'Preparing', color: '#7c2d12', bg: '#ffedd5', border: '#fdba74' },
  READY: { label: 'Ready', color: '#15803d', bg: '#dcfce7', border: '#86efac' },
  SERVED: { label: 'Served', color: '#374151', bg: '#f3f4f6', border: '#d1d5db' },
  CANCELLED: { label: 'Cancelled', color: '#b91c1c', bg: '#fee2e2', border: '#fca5a5' },
};

export const PAYMENT_STATUS_META = {
  PENDING: { label: 'Payment Pending', color: '#b45309', bg: '#fef3c7', border: '#fcd34d' },
  PAID: { label: 'Paid', color: '#15803d', bg: '#dcfce7', border: '#86efac' },
};
