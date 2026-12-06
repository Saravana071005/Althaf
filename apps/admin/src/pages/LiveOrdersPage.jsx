import React, { useMemo, useState } from 'react';
import { Search, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { ORDER_STATUS } from '../../../../shared/constants/orderStatus.js';
import {
  formatCurrency,
  formatOrderTime,
  formatRelativeTime,
  formatTableLabel,
} from '../../../../shared/utils/formatters.js';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadges';
import { useAdmin } from '../context/AdminContext';

const STATUS_FILTERS = [
  { key: 'ALL', label: 'All Orders' },
  { key: ORDER_STATUS.NEW, label: 'New' },
  { key: ORDER_STATUS.ACCEPTED, label: 'Accepted' },
  { key: ORDER_STATUS.PREPARING, label: 'Preparing' },
  { key: ORDER_STATUS.READY, label: 'Ready' },
  { key: ORDER_STATUS.SERVED, label: 'Served' },
  { key: ORDER_STATUS.CANCELLED, label: 'Cancelled' },
];

export default function LiveOrdersPage() {
  const { orders, updateOrderStatus, markOrderPaid, showToast } = useAdmin();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tableFilter, setTableFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingOrder, setCancellingOrder] = useState(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchStatus = statusFilter === 'ALL' || order.orderStatus === statusFilter;
      const matchTable = tableFilter === 'ALL' || order.tableNumber === Number(tableFilter);
      const matchQ =
        !q ||
        order.orderCode.toLowerCase().includes(q) ||
        formatTableLabel(order.tableNumber).toLowerCase().includes(q) ||
        order.items.some((i) => i.productName.toLowerCase().includes(q));
      return matchStatus && matchTable && matchQ;
    });
  }, [orders, statusFilter, tableFilter, searchQuery]);

  return (
    <div>
      <div className="card" style={{ padding: '1rem 1.15rem', marginBottom: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <div className="search-input-wrap" style={{ maxWidth: 320 }}>
            <Search size={16} className="search-input-wrap__icon" />
            <input
              type="search"
              className="input-field search-input-wrap__input"
              placeholder="Search #orderCode, Table, Dish..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select
            className="select-field"
            style={{ width: 'auto', minWidth: 145 }}
            value={tableFilter}
            onChange={(e) => setTableFilter(e.target.value)}
            aria-label="Filter by table"
          >
            <option value="ALL">All Tables</option>
            {[1, 2, 3, 4, 5, 6].map((num) => (
              <option key={num} value={String(num)}>
                {formatTableLabel(num)}
              </option>
            ))}
          </select>
          <span style={{ fontSize: '0.84rem', color: 'var(--color-muted)', fontWeight: 600 }}>
            {filteredOrders.length} orders
          </span>
        </div>

        <div className="filter-pills-scroll">
          {STATUS_FILTERS.map((f) => {
            const count =
              f.key === 'ALL' ? orders.length : orders.filter((o) => o.orderStatus === f.key).length;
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
        <EmptyState icon={Clock} title="No orders found" description="Incoming orders from Customer QR Ordering appear here in real time." />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '1rem' }}>
          {filteredOrders.map((order) => (
            <article key={order._id} className="card" style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <strong style={{ fontSize: '1.12rem', color: 'var(--color-burgundy-dark)' }}>{order.orderCode}</strong>
                    <span className="badge badge-burgundy">{formatTableLabel(order.tableNumber)}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                    {formatOrderTime(order.createdAt)} ({formatRelativeTime(order.createdAt)})
                  </div>
                </div>
                <OrderStatusBadge status={order.orderStatus} />
              </div>

              <div style={{ background: 'var(--color-ivory)', borderRadius: 'var(--radius-sm)', padding: '0.7rem 0.85rem', display: 'flex', flexDirection: 'column', gap: '0.32rem', fontSize: '0.88rem' }}>
                {order.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{item.productName} × <strong>{item.quantity}</strong></span>
                    <span style={{ fontWeight: 600 }}>{formatCurrency(item.lineTotal)}</span>
                  </div>
                ))}
                {order.customerNote ? (
                  <div style={{ marginTop: 4, paddingTop: 4, borderTop: '1px dashed var(--color-border-strong)', fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                    Note: {order.customerNote}
                  </div>
                ) : null}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '1.1rem', color: 'var(--color-burgundy-dark)' }}>{formatCurrency(order.totalAmount)}</strong>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <span className="badge badge-gold">{order.paymentMethod}</span>
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.7rem', display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <select
                  className="select-field"
                  style={{ width: 'auto', minWidth: 140, padding: '0.36rem 0.6rem', fontSize: '0.84rem' }}
                  value={order.orderStatus}
                  onChange={async (e) => {
                    if (e.target.value === ORDER_STATUS.CANCELLED) {
                      setCancellingOrder(order);
                    } else {
                      try {
                        await updateOrderStatus(order._id, e.target.value);
                      } catch (err) {
                        showToast(err.message, 'error');
                      }
                    }
                  }}
                >
                  {Object.values(ORDER_STATUS).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>

                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  {order.paymentStatus === 'PENDING' && order.orderStatus !== 'CANCELLED' ? (
                    <button type="button" className="btn btn-success btn-sm" onClick={() => markOrderPaid(order._id)}>
                      <CheckCircle2 size={14} /> Mark Paid
                    </button>
                  ) : null}
                  {order.orderStatus !== 'CANCELLED' && order.orderStatus !== 'SERVED' ? (
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setCancellingOrder(order)}>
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
        message={cancellingOrder ? `Cancel Order ${cancellingOrder.orderCode}?` : ''}
        confirmLabel="Cancel Order"
        variant="danger"
        onConfirm={async () => {
          if (cancellingOrder) await updateOrderStatus(cancellingOrder._id, ORDER_STATUS.CANCELLED);
          setCancellingOrder(null);
        }}
        onCancel={() => setCancellingOrder(null)}
      />
    </div>
  );
}
