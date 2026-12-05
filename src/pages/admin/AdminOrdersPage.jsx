import React, { useMemo, useState } from 'react';
import { Search, Clock, CheckCircle2, XCircle } from 'lucide-react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadges';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  formatCurrency,
  formatOrderTime,
  formatRelativeTime,
  formatTableLabel,
} from '../../utils/formatters';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All Orders' },
  { key: 'NEW', label: 'New' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'READY', label: 'Ready' },
  { key: 'SERVED', label: 'Served' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export default function AdminOrdersPage() {
  useDocumentTitle('Live Orders');
  const { orders, updateOrderStatus, markOrderPaid } = useRestaurant();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingOrder, setCancellingOrder] = useState(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === 'ALL' || order.orderStatus === statusFilter;
      const matchesQuery =
        !q ||
        order.id.toLowerCase().includes(q) ||
        formatTableLabel(order.tableNumber).toLowerCase().includes(q) ||
        order.items.some((i) => i.name.toLowerCase().includes(q));
      return matchesStatus && matchesQuery;
    });
  }, [orders, statusFilter, searchQuery]);

  return (
    <div>
      <div
        className="card"
        style={{
          padding: '1rem 1.15rem',
          marginBottom: '1.2rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <div className="search-input-wrap" style={{ maxWidth: 340 }}>
            <Search size={16} className="search-input-wrap__icon" />
            <input
              type="search"
              className="input-field search-input-wrap__input"
              placeholder="Search Order #5612, Table 03, Dish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <span style={{ fontSize: '0.85rem', color: 'var(--color-muted)', fontWeight: 600 }}>
            {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
          </span>
        </div>

        <div className="filter-pills-scroll">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.key === 'ALL'
                ? orders.length
                : orders.filter((o) => o.orderStatus === f.key).length;
            return (
              <button
                key={f.key}
                type="button"
                className={`filter-pill ${statusFilter === f.key ? 'filter-pill--active' : ''}`}
                onClick={() => setStatusFilter(f.key)}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No orders in this status"
          description="Incoming dine-in customer orders will appear here automatically."
          action={
            statusFilter !== 'ALL' ? (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setStatusFilter('ALL')}
              >
                View All Orders
              </button>
            ) : null
          }
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: '1rem',
          }}
        >
          {filteredOrders.map((order) => (
            <article key={order.id} className="card" style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <strong style={{ fontSize: '1.15rem', color: 'var(--color-burgundy-dark)' }}>
                      {order.id}
                    </strong>
                    <span className="badge badge-burgundy">{formatTableLabel(order.tableNumber)}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginTop: 2 }}>
                    {formatOrderTime(order.createdAt)} ({formatRelativeTime(order.createdAt)})
                  </div>
                </div>

                <OrderStatusBadge status={order.orderStatus} />
              </div>

              <div
                style={{
                  background: 'var(--color-ivory)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.7rem 0.85rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                  fontSize: '0.88rem',
                }}
              >
                {order.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>
                      {item.name} × <strong>{item.quantity}</strong>
                    </span>
                    <span style={{ fontWeight: 600 }}>
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
                {order.customerNote ? (
                  <div
                    style={{
                      marginTop: '0.25rem',
                      paddingTop: '0.35rem',
                      borderTop: '1px dashed var(--color-border-strong)',
                      fontSize: '0.79rem',
                      color: 'var(--color-muted)',
                    }}
                  >
                    Note: {order.customerNote}
                  </div>
                ) : null}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-muted)' }}>Total Amount</div>
                  <strong style={{ fontSize: '1.12rem', color: 'var(--color-burgundy-dark)' }}>
                    {formatCurrency(order.totalAmount)}
                  </strong>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <span className="badge badge-gold">{order.paymentMethod}</span>
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>

              <div
                style={{
                  paddingTop: '0.75rem',
                  borderTop: '1px solid var(--color-border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <select
                  className="select-field"
                  style={{ width: 'auto', minWidth: 142, padding: '0.38rem 0.65rem', fontSize: '0.84rem' }}
                  value={order.orderStatus}
                  onChange={(e) => {
                    if (e.target.value === 'CANCELLED') {
                      setCancellingOrder(order);
                    } else {
                      updateOrderStatus(order.id, e.target.value);
                    }
                  }}
                  aria-label={`Update status for order ${order.id}`}
                >
                  <option value="NEW">New</option>
                  <option value="ACCEPTED">Accepted</option>
                  <option value="PREPARING">Preparing</option>
                  <option value="READY">Ready</option>
                  <option value="SERVED">Served</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>

                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {order.paymentStatus === 'PENDING' && order.orderStatus !== 'CANCELLED' ? (
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => markOrderPaid(order.id)}
                    >
                      <CheckCircle2 size={14} />
                      Mark Paid
                    </button>
                  ) : null}
                  {order.orderStatus !== 'CANCELLED' && order.orderStatus !== 'SERVED' ? (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setCancellingOrder(order)}
                      aria-label={`Cancel order ${order.id}`}
                    >
                      <XCircle size={14} />
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancellingOrder)}
        title="Cancel Dine-In Order?"
        message={
          cancellingOrder
            ? `Are you sure you want to mark Order ${cancellingOrder.id} (${formatTableLabel(cancellingOrder.tableNumber)}) as Cancelled?`
            : ''
        }
        confirmLabel="Cancel Order"
        variant="danger"
        onConfirm={() => {
          if (cancellingOrder) updateOrderStatus(cancellingOrder.id, 'CANCELLED');
          setCancellingOrder(null);
        }}
        onCancel={() => setCancellingOrder(null)}
      />
    </div>
  );
}
