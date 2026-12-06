import React, { useMemo, useState } from 'react';
import { ChefHat, Utensils, CheckCheck, Clock, ShieldAlert } from 'lucide-react';
import { normalizeOrderStatus, ORDER_STATUS } from '../../../../shared/constants/orderStatus.js';
import { PAYMENT_STATUS } from '../../../../shared/constants/payment.js';
import {
  formatOrderTime,
  formatRelativeTime,
  formatTableLabel,
} from '../../../../shared/utils/formatters.js';
import EmptyState from '../components/EmptyState';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadges';
import { useAdmin } from '../context/AdminContext';

export default function KitchenDashboardPage() {
  const { orders, updateOrderStatus, showToast } = useAdmin();
  const [queueView, setQueueView] = useState('all');
  const [busyOrderId, setBusyOrderId] = useState('');

  const normalizedOrders = useMemo(
    () =>
      orders.map((order) => ({
        ...order,
        orderStatus: normalizeOrderStatus(order.orderStatus, order.paymentStatus),
      })),
    [orders]
  );

  const acceptedCount = normalizedOrders.filter(
    (o) => o.orderStatus === ORDER_STATUS.ACCEPTED && o.paymentStatus === PAYMENT_STATUS.PAID
  ).length;
  const pendingCount = normalizedOrders.filter(
    (o) => o.orderStatus === ORDER_STATUS.PENDING
  ).length;
  const servedCount = normalizedOrders.filter(
    (o) => o.orderStatus === ORDER_STATUS.SERVED
  ).length;

  const groupedByTable = useMemo(() => {
    const filtered = normalizedOrders.filter((order) => {
      if (order.orderStatus === ORDER_STATUS.CANCELLED) return false;
      if (queueView === 'accepted') {
        return order.orderStatus === ORDER_STATUS.ACCEPTED;
      }
      if (queueView === 'pending') {
        return order.orderStatus === ORDER_STATUS.PENDING;
      }
      if (queueView === 'served') {
        return order.orderStatus === ORDER_STATUS.SERVED;
      }
      return true;
    });

    const map = new Map();
    for (const ord of filtered) {
      if (!map.has(ord.tableNumber)) map.set(ord.tableNumber, []);
      map.get(ord.tableNumber).push(ord);
    }

    const orderPriority = {
      [ORDER_STATUS.ACCEPTED]: 0,
      [ORDER_STATUS.PENDING]: 1,
      [ORDER_STATUS.SERVED]: 2,
    };

    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([tableNumber, tableOrders]) => ({
        tableNumber,
        orders: tableOrders.sort((a, b) => {
          const priDiff = (orderPriority[a.orderStatus] ?? 9) - (orderPriority[b.orderStatus] ?? 9);
          if (priDiff !== 0) return priDiff;
          return new Date(b.createdAt) - new Date(a.createdAt);
        }),
        hasAccepted: tableOrders.some((o) => o.orderStatus === ORDER_STATUS.ACCEPTED),
      }));
  }, [normalizedOrders, queueView]);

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

  return (
    <div>
      <div className="card" style={{ padding: '1rem 1.2rem', marginBottom: '1.2rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem' }}>
        <div className="availability-pills">
          <button
            type="button"
            className={`filter-pill ${queueView === 'all' ? 'filter-pill--active' : ''}`}
            onClick={() => setQueueView('all')}
          >
            All Kitchen Orders ({acceptedCount + pendingCount + servedCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${queueView === 'accepted' ? 'filter-pill--active' : ''}`}
            onClick={() => setQueueView('accepted')}
          >
            Accepted to Serve ({acceptedCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${queueView === 'pending' ? 'filter-pill--active' : ''}`}
            onClick={() => setQueueView('pending')}
          >
            Payment Pending ({pendingCount})
          </button>
          <button
            type="button"
            className={`filter-pill ${queueView === 'served' ? 'filter-pill--active' : ''}`}
            onClick={() => setQueueView('served')}
          >
            Served ({servedCount})
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-gold">{acceptedCount} Accepted</span>
          <span className="badge badge-limited">{pendingCount} Unpaid</span>
          <span className="badge badge-available">{servedCount} Served</span>
        </div>
      </div>

      {groupedByTable.length === 0 ? (
        <EmptyState
          icon={ChefHat}
          title={queueView === 'served' ? 'No Served Orders Yet' : 'Kitchen Queue Clear'}
          description="Paid orders accepted from Admin Live Orders or Billing appear here automatically without refreshing."
        />
      ) : (
        <div className="kitchen-grid">
          {groupedByTable.map((group) => (
            <section
              key={group.tableNumber}
              className={`card kitchen-table-card ${group.hasAccepted ? 'kitchen-table-card--alert' : ''}`}
            >
              <div className="kitchen-table-card__head">
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--color-gold-bright)', fontWeight: 700 }}>
                    Dine-In Station
                  </div>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
                    {formatTableLabel(group.tableNumber)}
                  </h2>
                </div>
                <span className={`badge ${group.hasAccepted ? 'badge-gold' : 'badge-available'}`}>
                  {group.orders.length} Ticket(s)
                </span>
              </div>

              <div>
                {group.orders.map((order) => {
                  const isPaid = order.paymentStatus === PAYMENT_STATUS.PAID;
                  const canServe = isPaid && order.orderStatus === ORDER_STATUS.ACCEPTED;
                  const isServed = order.orderStatus === ORDER_STATUS.SERVED;
                  const isBusy = busyOrderId === order._id;

                  return (
                    <div key={order._id} className="kitchen-order-block">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <strong style={{ fontSize: '1.12rem', color: 'var(--color-burgundy-dark)' }}>
                            ORDER {order.orderCode}
                          </strong>
                          <span style={{ marginLeft: '0.5rem', fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                            {formatOrderTime(order.createdAt)} ({formatRelativeTime(order.createdAt)})
                          </span>
                        </div>
                        <OrderStatusBadge status={order.orderStatus} paymentStatus={order.paymentStatus} />
                      </div>

                      <ul className="kitchen-items-list">
                        {order.items.map((item, idx) => (
                          <li key={`${item.productId}-${idx}`}>
                            <span>{item.productName}</span>
                            <span style={{ color: 'var(--color-burgundy)', fontWeight: 800 }}>× {item.quantity}</span>
                          </li>
                        ))}
                      </ul>

                      {order.customerNote ? (
                        <div style={{ padding: '0.45rem 0.65rem', borderRadius: 6, background: '#fef3c7', color: '#78350f', fontSize: '0.84rem', fontWeight: 600, marginBottom: '0.65rem' }}>
                          Note: {order.customerNote}
                        </div>
                      ) : null}

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem', fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                        <span>{formatTableLabel(order.tableNumber)}</span>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                          <span>{order.paymentMethod}</span>
                          <PaymentStatusBadge status={order.paymentStatus} />
                        </div>
                      </div>

                      {canServe ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ width: '100%' }}
                          disabled={isBusy}
                          onClick={() => handleMarkServed(order._id)}
                        >
                          <Utensils size={16} /> {isBusy ? 'Updating...' : 'Mark as Served'}
                        </button>
                      ) : isServed ? (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            padding: '0.5rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--status-available-bg)',
                            color: 'var(--status-available-text)',
                            fontWeight: 700,
                            fontSize: '0.84rem',
                          }}
                        >
                          <CheckCheck size={16} /> Served • Completed
                        </div>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            padding: '0.5rem 0.75rem',
                            borderRadius: 'var(--radius-sm)',
                            background: 'var(--status-limited-bg)',
                            color: 'var(--status-limited-text)',
                            fontWeight: 600,
                            fontSize: '0.82rem',
                          }}
                        >
                          {isPaid ? <Clock size={15} /> : <ShieldAlert size={15} />}
                          Payment Pending — Verify Payment Before Serving
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
