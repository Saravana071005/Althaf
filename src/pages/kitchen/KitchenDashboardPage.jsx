import React, { useMemo, useState } from 'react';
import { ChefHat, Bell, Check, Flame, Utensils, Sparkles } from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadges';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatOrderTime, formatRelativeTime, formatTableLabel } from '../../utils/formatters';

export default function KitchenDashboardPage() {
  useDocumentTitle('Chef Kitchen Dashboard');
  const { orders, updateOrderStatus } = useRestaurant();
  const [queueView, setQueueView] = useState('active'); // 'active' | 'served'

  const groupedByTable = useMemo(() => {
    const filtered = orders.filter((order) => {
      if (queueView === 'active') {
        return order.orderStatus !== 'SERVED' && order.orderStatus !== 'CANCELLED';
      }
      return order.orderStatus === 'SERVED';
    });

    const map = new Map();
    for (const order of filtered) {
      if (!map.has(order.tableNumber)) {
        map.set(order.tableNumber, []);
      }
      map.get(order.tableNumber).push(order);
    }

    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([tableNumber, tableOrders]) => ({
        tableNumber,
        orders: tableOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
        hasNewOrder: tableOrders.some((o) => o.orderStatus === 'NEW'),
      }));
  }, [orders, queueView]);

  const newOrdersCount = orders.filter((o) => o.orderStatus === 'NEW').length;

  const renderPrimaryAction = (order) => {
    switch (order.orderStatus) {
      case 'NEW':
        return (
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={() => updateOrderStatus(order.id, 'ACCEPTED')}
          >
            <Check size={16} />
            Accept Order
          </button>
        );
      case 'ACCEPTED':
        return (
          <button
            type="button"
            className="btn btn-gold"
            style={{ flex: 1 }}
            onClick={() => updateOrderStatus(order.id, 'PREPARING')}
          >
            <Flame size={16} />
            Start Preparing
          </button>
        );
      case 'PREPARING':
        return (
          <button
            type="button"
            className="btn btn-success"
            style={{ flex: 1 }}
            onClick={() => updateOrderStatus(order.id, 'READY')}
          >
            <Sparkles size={16} />
            Mark Ready
          </button>
        );
      case 'READY':
        return (
          <button
            type="button"
            className="btn btn-secondary"
            style={{ flex: 1 }}
            onClick={() => updateOrderStatus(order.id, 'SERVED')}
          >
            <Utensils size={16} />
            Mark Served
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div>
      <div
        className="card"
        style={{
          padding: '1rem 1.2rem',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div className="availability-pills">
            <button
              type="button"
              className={`filter-pill ${queueView === 'active' ? 'filter-pill--active' : ''}`}
              onClick={() => setQueueView('active')}
            >
              Active Kitchen Queue
            </button>
            <button
              type="button"
              className={`filter-pill ${queueView === 'served' ? 'filter-pill--active' : ''}`}
              onClick={() => setQueueView('served')}
            >
              Served History
            </button>
          </div>
        </div>

        {newOrdersCount > 0 ? (
          <div
            className="badge badge-limited"
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.84rem' }}
          >
            <Bell size={15} />
            Visual Alert: {newOrdersCount} NEW {newOrdersCount === 1 ? 'order' : 'orders'} awaiting
            acceptance
          </div>
        ) : (
          <span style={{ fontSize: '0.86rem', color: 'var(--color-muted)', fontWeight: 600 }}>
            All incoming orders acknowledged
          </span>
        )}
      </div>

      {groupedByTable.length === 0 ? (
        <EmptyState
          icon={ChefHat}
          title={
            queueView === 'active'
              ? 'Kitchen Queue is Clear'
              : 'No Served Orders Yet'
          }
          description={
            queueView === 'active'
              ? 'New dine-in table orders will appear here grouped by table number.'
              : 'Completed orders marked as Served will appear here.'
          }
        />
      ) : (
        <div className="kitchen-grid">
          {groupedByTable.map((group) => (
            <section
              key={group.tableNumber}
              className={`card kitchen-table-card ${
                group.hasNewOrder ? 'kitchen-table-card--alert' : ''
              }`}
            >
              <div className="kitchen-table-card__head">
                <div>
                  <div
                    style={{
                      fontSize: '0.74rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.09em',
                      color: 'var(--color-gold-bright)',
                      fontWeight: 700,
                    }}
                  >
                    Dine-In Station
                  </div>
                  <h2
                    style={{
                      margin: 0,
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.45rem',
                      letterSpacing: '0.04em',
                    }}
                  >
                    TABLE {String(group.tableNumber).padStart(2, '0')}
                  </h2>
                </div>

                <div style={{ textAlign: 'right' }}>
                  {group.hasNewOrder ? (
                    <span className="badge badge-limited">NEW ALERT</span>
                  ) : (
                    <span className="badge badge-gold">
                      {group.orders.length} {group.orders.length === 1 ? 'Ticket' : 'Tickets'}
                    </span>
                  )}
                </div>
              </div>

              <div>
                {group.orders.map((order) => (
                  <div key={order.id} className="kitchen-order-block">
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <strong
                          style={{
                            fontSize: '1.12rem',
                            color: 'var(--color-burgundy-dark)',
                          }}
                        >
                          ORDER {order.id}
                        </strong>
                        <span
                          style={{
                            marginLeft: '0.5rem',
                            fontSize: '0.8rem',
                            color: 'var(--color-muted)',
                          }}
                        >
                          {formatOrderTime(order.createdAt)} ({formatRelativeTime(order.createdAt)})
                        </span>
                      </div>
                      <OrderStatusBadge status={order.orderStatus} />
                    </div>

                    <ul className="kitchen-items-list">
                      {order.items.map((item, idx) => (
                        <li key={`${item.productId}-${idx}`}>
                          <span>{item.name}</span>
                          <span style={{ color: 'var(--color-burgundy)', fontWeight: 800 }}>
                            × {item.quantity}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.customerNote ? (
                      <div
                        style={{
                          padding: '0.45rem 0.65rem',
                          borderRadius: 6,
                          background: '#fef3c7',
                          color: '#78350f',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          marginBottom: '0.7rem',
                        }}
                      >
                        Kitchen Note: {order.customerNote}
                      </div>
                    ) : null}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        marginBottom: '0.65rem',
                        fontSize: '0.8rem',
                        color: 'var(--color-muted)',
                      }}
                    >
                      <span>{formatTableLabel(order.tableNumber)}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span>{order.paymentMethod}</span>
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </div>

                    {queueView === 'active' ? (
                      <div style={{ display: 'flex', gap: '0.55rem' }}>
                        {renderPrimaryAction(order)}
                      </div>
                    ) : null}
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
