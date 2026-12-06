import React, { useMemo, useState } from 'react';
import { ChefHat, Bell, Check, Flame, Sparkles, Utensils } from 'lucide-react';
import { ORDER_STATUS } from '../../../../shared/constants/orderStatus.js';
import { formatOrderTime, formatRelativeTime, formatTableLabel } from '../../../../shared/utils/formatters.js';
import EmptyState from '../components/EmptyState';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadges';
import { useAdmin } from '../context/AdminContext';

export default function KitchenDashboardPage() {
  const { orders, updateOrderStatus } = useAdmin();
  const [queueView, setQueueView] = useState('active');

  const groupedByTable = useMemo(() => {
    const filtered = orders.filter((order) =>
      queueView === 'active'
        ? !['SERVED', 'CANCELLED'].includes(order.orderStatus)
        : order.orderStatus === 'SERVED'
    );

    const map = new Map();
    for (const ord of filtered) {
      if (!map.has(ord.tableNumber)) map.set(ord.tableNumber, []);
      map.get(ord.tableNumber).push(ord);
    }

    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([tableNumber, tableOrders]) => ({
        tableNumber,
        orders: tableOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
        hasNew: tableOrders.some((o) => o.orderStatus === ORDER_STATUS.NEW),
      }));
  }, [orders, queueView]);

  const newCount = orders.filter((o) => o.orderStatus === ORDER_STATUS.NEW).length;

  const renderAction = (order) => {
    switch (order.orderStatus) {
      case ORDER_STATUS.NEW:
        return (
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => updateOrderStatus(order._id, ORDER_STATUS.ACCEPTED)}>
            <Check size={16} /> Accept Order
          </button>
        );
      case ORDER_STATUS.ACCEPTED:
        return (
          <button type="button" className="btn btn-gold" style={{ flex: 1 }} onClick={() => updateOrderStatus(order._id, ORDER_STATUS.PREPARING)}>
            <Flame size={16} /> Start Preparing
          </button>
        );
      case ORDER_STATUS.PREPARING:
        return (
          <button type="button" className="btn btn-success" style={{ flex: 1 }} onClick={() => updateOrderStatus(order._id, ORDER_STATUS.READY)}>
            <Sparkles size={16} /> Mark Ready
          </button>
        );
      case ORDER_STATUS.READY:
        return (
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => updateOrderStatus(order._id, ORDER_STATUS.SERVED)}>
            <Utensils size={16} /> Mark Served
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div>
      <div className="card" style={{ padding: '1rem 1.2rem', marginBottom: '1.2rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem' }}>
        <div className="availability-pills">
          <button type="button" className={`filter-pill ${queueView === 'active' ? 'filter-pill--active' : ''}`} onClick={() => setQueueView('active')}>
            Active Kitchen Queue
          </button>
          <button type="button" className={`filter-pill ${queueView === 'served' ? 'filter-pill--active' : ''}`} onClick={() => setQueueView('served')}>
            Served Orders
          </button>
        </div>

        {newCount > 0 ? (
          <span className="badge badge-limited" style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem' }}>
            <Bell size={15} /> Visual Alert: {newCount} NEW {newCount === 1 ? 'order' : 'orders'}
          </span>
        ) : (
          <span style={{ fontSize: '0.86rem', color: 'var(--color-muted)', fontWeight: 600 }}>Kitchen queue acknowledged</span>
        )}
      </div>

      {groupedByTable.length === 0 ? (
        <EmptyState icon={ChefHat} title={queueView === 'active' ? 'Kitchen Queue Clear' : 'No Served Orders Yet'} description="Incoming orders grouped by dining table appear here via Socket.IO." />
      ) : (
        <div className="kitchen-grid">
          {groupedByTable.map((group) => (
            <section key={group.tableNumber} className={`card kitchen-table-card ${group.hasNew ? 'kitchen-table-card--alert' : ''}`}>
              <div className="kitchen-table-card__head">
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--color-gold-bright)', fontWeight: 700 }}>
                    Dine-In Station
                  </div>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.45rem' }}>
                    TABLE {String(group.tableNumber).padStart(2, '0')}
                  </h2>
                </div>
                {group.hasNew ? (
                  <span className="badge badge-limited">NEW ALERT</span>
                ) : (
                  <span className="badge badge-gold">{group.orders.length} Ticket(s)</span>
                )}
              </div>

              <div>
                {group.orders.map((order) => (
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
                      <OrderStatusBadge status={order.orderStatus} />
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

                    {queueView === 'active' ? <div style={{ display: 'flex' }}>{renderAction(order)}</div> : null}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
