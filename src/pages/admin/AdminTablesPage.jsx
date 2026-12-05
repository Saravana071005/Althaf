import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, QrCode, Receipt, ExternalLink, X, CheckCircle2 } from 'lucide-react';
import QrCodeDisplay from '../../components/common/QrCodeDisplay';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadges';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { buildTableAbsoluteUrl, buildTableRelativeUrl } from '../../utils/qrGenerator';
import { formatCurrency, formatOrderTime, formatTableLabel } from '../../utils/formatters';
import '../../components/common/CommonModals.css';

export default function AdminTablesPage() {
  useDocumentTitle('Table Management');
  const { tables, setTableOccupancy, markOrderPaid } = useRestaurant();
  const [selectedTableNumber, setSelectedTableNumber] = useState(null);

  const selectedTable = tables.find((t) => t.tableNumber === selectedTableNumber) || null;

  const getStatusBadgeClass = (status) => {
    if (status === 'Available') return 'badge-available';
    if (status === 'Occupied') return 'badge-gold';
    return 'badge-burgundy';
  };

  return (
    <div>
      <div
        className="card"
        style={{
          padding: '1rem 1.2rem',
          marginBottom: '1.2rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <div>
          <strong style={{ color: 'var(--color-burgundy-dark)' }}>
            6 Dine-In Tables (4 Seats Each)
          </strong>
          <div style={{ fontSize: '0.84rem', color: 'var(--color-muted)' }}>
            Click any table card to inspect grouped orders, separate Order IDs, and occupancy.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="badge badge-available">Available</span>
          <span className="badge badge-gold">Occupied</span>
          <span className="badge badge-burgundy">Has Active Order</span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
          gap: '1.1rem',
        }}
      >
        {tables.map((table) => (
          <article
            key={table.tableNumber}
            className="card"
            onClick={() => setSelectedTableNumber(table.tableNumber)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedTableNumber(table.tableNumber);
              }
            }}
            style={{
              padding: '1.15rem',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              transition: 'transform 160ms ease, box-shadow 160ms ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.35rem',
                    color: 'var(--color-burgundy-dark)',
                  }}
                >
                  {formatTableLabel(table.tableNumber)}
                </h2>
                <div
                  style={{
                    fontSize: '0.82rem',
                    color: 'var(--color-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                  }}
                >
                  <Users size={13} /> Capacity: {table.capacity} Guests
                </div>
              </div>

              <span className={`badge ${getStatusBadgeClass(table.effectiveStatus)}`}>
                {table.effectiveStatus}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--color-ivory)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem 0.9rem',
                gap: '0.75rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                  Active Orders
                </div>
                <strong style={{ fontSize: '1.05rem', color: 'var(--color-charcoal)' }}>
                  {table.activeOrders.length}{' '}
                  {table.activeOrders.length === 1 ? 'Order' : 'Orders'}
                </strong>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-burgundy)', fontWeight: 700 }}>
                  Total: {formatCurrency(table.totalActiveAmount)}
                </div>
              </div>

              <QrCodeDisplay
                value={buildTableAbsoluteUrl(table.tableNumber)}
                size={68}
                alt={`${formatTableLabel(table.tableNumber)} mini QR`}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', color: 'var(--color-muted)' }}>
              <span>Click to view table details</span>
              <span style={{ color: 'var(--color-burgundy)', fontWeight: 700 }}>
                Inspect →
              </span>
            </div>
          </article>
        ))}
      </div>

      {selectedTable ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="table-modal-title">
          <div className="modal-card modal-card--lg">
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="modal-icon-circle">
                  <Receipt size={18} />
                </span>
                <div>
                  <h3 id="table-modal-title" className="modal-title">
                    {formatTableLabel(selectedTable.tableNumber)} Details
                  </h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                    Capacity: {selectedTable.capacity} Seats • Status:{' '}
                    <strong>{selectedTable.effectiveStatus}</strong>
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedTableNumber(null)}
                aria-label="Close table details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  padding: '0.95rem 1.1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-ivory)',
                  border: '1px solid var(--color-border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.95rem' }}>
                  <QrCodeDisplay
                    value={buildTableAbsoluteUrl(selectedTable.tableNumber)}
                    size={84}
                    alt={`${formatTableLabel(selectedTable.tableNumber)} QR`}
                  />
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--color-burgundy-dark)' }}>
                      <QrCode size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      Table QR Endpoint
                    </div>
                    <code style={{ fontSize: '0.8rem', color: 'var(--color-burgundy)' }}>
                      {buildTableRelativeUrl(selectedTable.tableNumber)}
                    </code>
                    <div style={{ marginTop: '0.45rem' }}>
                      <Link
                        to={buildTableRelativeUrl(selectedTable.tableNumber)}
                        className="btn btn-outline btn-sm"
                      >
                        Open Customer View
                        <ExternalLink size={13} />
                      </Link>
                    </div>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginBottom: 4 }}>
                    Manual Occupancy (when idle)
                  </div>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        selectedTable.effectiveStatus === 'Available'
                          ? 'btn-success'
                          : 'btn-outline'
                      }`}
                      disabled={selectedTable.activeOrders.length > 0}
                      onClick={() => setTableOccupancy(selectedTable.tableNumber, 'Available')}
                    >
                      Available
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${
                        selectedTable.effectiveStatus === 'Occupied' ? 'btn-gold' : 'btn-outline'
                      }`}
                      disabled={selectedTable.activeOrders.length > 0}
                      onClick={() => setTableOccupancy(selectedTable.tableNumber, 'Occupied')}
                    >
                      Occupied
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '0.75rem',
                  }}
                >
                  <h4
                    style={{
                      margin: 0,
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.12rem',
                      color: 'var(--color-burgundy-dark)',
                    }}
                  >
                    Grouped Table Orders ({selectedTable.allOrders.length})
                  </h4>
                  <div style={{ fontWeight: 800, color: 'var(--color-burgundy-dark)' }}>
                    Active Total: {formatCurrency(selectedTable.totalActiveAmount)}
                  </div>
                </div>

                {selectedTable.allOrders.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '0.9rem' }}>
                    No dine-in orders recorded for this table yet.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                    {selectedTable.allOrders.map((order) => (
                      <div
                        key={order.id}
                        className="card"
                        style={{ padding: '0.9rem 1rem', background: 'var(--color-surface-elevated)' }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '0.5rem',
                            marginBottom: '0.45rem',
                          }}
                        >
                          <div>
                            <strong style={{ color: 'var(--color-burgundy-dark)' }}>{order.id}</strong>
                            <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                              {formatOrderTime(order.createdAt)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <OrderStatusBadge status={order.orderStatus} />
                            <PaymentStatusBadge status={order.paymentStatus} />
                          </div>
                        </div>

                        <div style={{ fontSize: '0.88rem', color: 'var(--color-charcoal-soft)' }}>
                          {order.items.map((i) => `${i.name} × ${i.quantity}`).join(' • ')}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: '0.6rem',
                          }}
                        >
                          <span>
                            {order.paymentMethod} •{' '}
                            <strong>{formatCurrency(order.totalAmount)}</strong>
                          </span>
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
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
