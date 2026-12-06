import React, { useMemo, useState } from 'react';
import {
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  Utensils,
  CheckCheck,
} from 'lucide-react';
import { normalizeOrderStatus, ORDER_STATUS } from '../../../../shared/constants/orderStatus.js';
import { PAYMENT_STATUS } from '../../../../shared/constants/payment.js';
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
  { key: ORDER_STATUS.PENDING, label: 'Not Paid' },
  { key: ORDER_STATUS.ACCEPTED, label: 'Accepted' },
  { key: ORDER_STATUS.SERVED, label: 'Served' },
];

export default function LiveOrdersPage() {
  const { orders, updateOrderStatus, markOrderPaid, showToast } = useAdmin();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tableFilter, setTableFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [busyOrderId, setBusyOrderId] = useState('');

  const normalizedOrders = useMemo(
    () =>
      orders.map((order) => ({
        ...order,
        orderStatus: normalizeOrderStatus(order.orderStatus, order.paymentStatus),
      })),
    [orders]
  );

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return normalizedOrders.filter((order) => {
      const matchStatus = statusFilter === 'ALL' || order.orderStatus === statusFilter;
      const matchTable = tableFilter === 'ALL' || order.tableNumber === Number(tableFilter);
      const matchQ =
        !q ||
        order.orderCode.toLowerCase().includes(q) ||
        formatTableLabel(order.tableNumber).toLowerCase().includes(q) ||
        order.items.some((i) => i.productName.toLowerCase().includes(q));
      return matchStatus && matchTable && matchQ;
    });
  }, [normalizedOrders, statusFilter, tableFilter, searchQuery]);

  const handleMarkPaid = async (orderId) => {
    if (busyOrderId === orderId) return;
    setBusyOrderId(orderId);
    try {
      await markOrderPaid(orderId);
    } catch (err) {
      showToast(err.message || 'Unable to verify payment.', 'error');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleMarkServed = async (orderId) => {
    if (busyOrderId === orderId) return;
    setBusyOrderId(orderId);
    try {
      await updateOrderStatus(orderId, ORDER_STATUS.SERVED);
    } catch (err) {
      showToast(err.message || 'Unable to mark order as served.', 'error');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingOrder || busyOrderId) return;
    const targetId = cancellingOrder._id;
    setBusyOrderId(targetId);
    try {
      await updateOrderStatus(targetId, ORDER_STATUS.CANCELLED);
      setCancellingOrder(null);
    } catch (err) {
      showToast(err.message || 'Unable to cancel order.', 'error');
    } finally {
      setBusyOrderId('');
    }
  };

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
              f.key === 'ALL'
                ? normalizedOrders.length
                : normalizedOrders.filter((o) => o.orderStatus === f.key).length;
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
          title="No orders found"
          description="Incoming orders from Customer QR Ordering appear here automatically."
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: '1rem' }}>
          {filteredOrders.map((order) => {
            const isBusy = busyOrderId === order._id;
            const isCancelled = order.orderStatus === ORDER_STATUS.CANCELLED;
            const isServed = order.orderStatus === ORDER_STATUS.SERVED;
            const isPaid = order.paymentStatus === PAYMENT_STATUS.PAID;
            const isAcceptedPaid = isPaid && order.orderStatus === ORDER_STATUS.ACCEPTED;
            const isPendingPayment = !isCancelled && !isPaid;

            return (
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
                  <OrderStatusBadge status={order.orderStatus} paymentStatus={order.paymentStatus} />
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
                    {!isPendingPayment ? (
                      <PaymentStatusBadge status={order.paymentStatus} />
                    ) : null}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '0.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {isPendingPayment ? (
                    <>
                      <span style={{ fontSize: '0.78rem', color: 'var(--status-unavailable-text)', fontWeight: 600 }}>
                        Verify {order.paymentMethod} payment to accept
                      </span>
                      <div style={{ display: 'flex', gap: '0.4rem', marginLeft: 'auto' }}>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          disabled={isBusy}
                          onClick={() => handleMarkPaid(order._id)}
                        >
                          <CheckCircle2 size={14} /> {isBusy ? 'Saving...' : 'Mark Paid'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy}
                          title="Cancel unpaid order"
                          onClick={() => setCancellingOrder(order)}
                        >
                          <XCircle size={14} />
                        </button>
                      </div>
                    </>
                  ) : isAcceptedPaid ? (
                    <>
                      <span style={{ fontSize: '0.78rem', color: 'var(--status-available-text)', fontWeight: 600 }}>
                        ACCEPTED • Ready to serve
                      </span>
                      <div style={{ display: 'flex', gap: '0.4rem', marginLeft: 'auto' }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={isBusy}
                          onClick={() => handleMarkServed(order._id)}
                        >
                          <Utensils size={14} /> {isBusy ? 'Saving...' : 'Mark as Served'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          disabled={isBusy}
                          title="Cancel paid order (manual refund required)"
                          onClick={() => setCancellingOrder(order)}
                        >
                          <XCircle size={14} />
                        </button>
                      </div>
                    </>
                  ) : isServed ? (
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="badge badge-available">
                        <CheckCheck size={14} /> Completed • SERVED
                      </span>
                      <span style={{ fontSize: '0.76rem', color: 'var(--color-muted)' }}>
                        Payment: {order.paymentStatus}
                      </span>
                    </div>
                  ) : (
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="badge badge-unavailable">
                        <XCircle size={14} /> CANCELLED
                      </span>
                      {isPaid ? (
                        <span style={{ fontSize: '0.76rem', color: 'var(--status-unavailable-text)', fontWeight: 600 }}>
                          Paid order — handle refund manually
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancellingOrder)}
        title={cancellingOrder?.paymentStatus === PAYMENT_STATUS.PAID ? 'Cancel Paid Order?' : 'Cancel Dine-In Order?'}
        message={
          cancellingOrder
            ? cancellingOrder.paymentStatus === PAYMENT_STATUS.PAID
              ? `Order ${cancellingOrder.orderCode} is already PAID (${formatCurrency(cancellingOrder.totalAmount)}). Cancelling does NOT issue an automatic refund — staff must process any customer refund manually. Confirm cancellation?`
              : `Cancel unpaid Order ${cancellingOrder.orderCode}?`
            : ''
        }
        confirmLabel="Cancel Order"
        variant="danger"
        onConfirm={handleConfirmCancel}
        onCancel={() => setCancellingOrder(null)}
      />
    </div>
  );
}
