import React, { useState } from 'react';
import { Users, Receipt, ExternalLink, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { TABLE_OCCUPANCY, TABLE_OCCUPANCY_LABELS } from '../../../../shared/constants/tables.js';
import { formatCurrency, formatOrderTime, formatTableLabel } from '../../../../shared/utils/formatters.js';
import { buildTableOrderUrl, resolveOrderingBaseUrl } from '../api/client';
import QrCodeDisplay from '../components/QrCodeDisplay';
import { OrderStatusBadge, PaymentStatusBadge } from '../components/StatusBadges';
import { useAdmin } from '../context/AdminContext';

export default function TableManagementPage() {
  const { tables, settings, setTableOccupancy, markOrderPaid } = useAdmin();
  const [selectedNum, setSelectedNum] = useState(null);

  const {
    baseOrderUrl,
    isValid: hasValidOrderingUrl,
    errorMessage: orderingUrlError,
  } = resolveOrderingBaseUrl(settings);
  const selectedTable = tables.find((t) => t.tableNumber === selectedNum) || null;

  const badgeCls = (status) => {
    if (status === TABLE_OCCUPANCY.AVAILABLE) return 'badge-available';
    if (status === TABLE_OCCUPANCY.OCCUPIED) return 'badge-gold';
    return 'badge-burgundy';
  };

  return (
    <div>
      <div className="card" style={{ padding: '1rem 1.2rem', marginBottom: '1.15rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        <div>
          <strong style={{ color: 'var(--color-burgundy-dark)' }}>6 Restaurant Tables (4 Members Each)</strong>
          <div style={{ fontSize: '0.84rem', color: 'var(--color-muted)' }}>
            Multiple customer orders from the same table QR group together while preserving separate Order Codes.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.45rem' }}>
          <span className="badge badge-available">Available</span>
          <span className="badge badge-gold">Occupied</span>
          <span className="badge badge-burgundy">Has Active Order</span>
        </div>
      </div>

      {!hasValidOrderingUrl ? (
        <div
          role="alert"
          className="card"
          style={{
            padding: '0.9rem 1.1rem',
            marginBottom: '1rem',
            background: 'var(--status-unavailable-bg)',
            borderColor: 'var(--status-unavailable-border)',
            color: 'var(--status-unavailable-text)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: '0.88rem',
            fontWeight: 600,
          }}
        >
          <AlertTriangle size={17} style={{ flexShrink: 0 }} />
          <span>{orderingUrlError}</span>
        </div>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '1.1rem' }}>
        {tables.map((table) => {
          const qrUrl = hasValidOrderingUrl
            ? buildTableOrderUrl(baseOrderUrl, table.tableNumber)
            : '';
          return (
            <article
              key={table.tableNumber}
              className="card"
              onClick={() => setSelectedNum(table.tableNumber)}
              style={{ padding: '1.15rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--color-burgundy-dark)' }}>
                    {formatTableLabel(table.tableNumber)}
                  </h2>
                  <div style={{ fontSize: '0.82rem', color: 'var(--color-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Users size={13} /> {table.capacity} Members
                  </div>
                </div>
                <span className={`badge ${badgeCls(table.effectiveStatus)}`}>
                  {TABLE_OCCUPANCY_LABELS[table.effectiveStatus] || table.effectiveStatus}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--color-ivory)', borderRadius: 'var(--radius-sm)', padding: '0.75rem 0.9rem', gap: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>Active Orders</div>
                  <strong>{table.activeOrders?.length || 0} Order(s)</strong>
                  <div style={{ fontSize: '0.84rem', color: 'var(--color-burgundy)', fontWeight: 700 }}>
                    Total: {formatCurrency(table.totalActiveAmount)}
                  </div>
                </div>
                <QrCodeDisplay value={qrUrl} size={68} alt={`${formatTableLabel(table.tableNumber)} QR`} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                <span>Click to inspect table orders</span>
                <strong style={{ color: 'var(--color-burgundy)' }}>Details →</strong>
              </div>
            </article>
          );
        })}
      </div>

      {selectedTable ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card modal-card--lg">
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="modal-icon-circle"><Receipt size={18} /></span>
                <div>
                  <h3 className="modal-title">{formatTableLabel(selectedTable.tableNumber)} Details</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                    Capacity: {selectedTable.capacity} Members • Status: {TABLE_OCCUPANCY_LABELS[selectedTable.effectiveStatus]}
                  </div>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setSelectedNum(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', padding: '0.95rem', borderRadius: 'var(--radius-md)', background: 'var(--color-ivory)', border: '1px solid var(--color-border)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.9rem' }}>
                  <QrCodeDisplay
                    value={hasValidOrderingUrl ? buildTableOrderUrl(baseOrderUrl, selectedTable.tableNumber) : ''}
                    size={84}
                    alt={`${formatTableLabel(selectedTable.tableNumber)} QR`}
                  />
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--color-burgundy-dark)' }}>Customer Ordering QR URL</div>
                    {hasValidOrderingUrl ? (
                      <>
                        <code style={{ fontSize: '0.78rem', color: 'var(--color-burgundy)', wordBreak: 'break-all' }}>
                          {buildTableOrderUrl(baseOrderUrl, selectedTable.tableNumber)}
                        </code>
                        <div style={{ marginTop: 6 }}>
                          <a
                            href={buildTableOrderUrl(baseOrderUrl, selectedTable.tableNumber)}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-outline btn-sm"
                          >
                            Open Customer View <ExternalLink size={13} />
                          </a>
                        </div>
                      </>
                    ) : (
                      <div style={{ fontSize: '0.8rem', color: 'var(--status-unavailable-text)', marginTop: 4 }}>
                        Set <code>VITE_ORDERING_APP_URL</code> to enable production Table QR links.
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginBottom: 4 }}>Manual Status (when idle)</div>
                  <div style={{ display: 'flex', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className={`btn btn-sm ${selectedTable.effectiveStatus === TABLE_OCCUPANCY.AVAILABLE ? 'btn-success' : 'btn-outline'}`}
                      disabled={(selectedTable.activeOrders?.length || 0) > 0}
                      onClick={() => setTableOccupancy(selectedTable.tableNumber, TABLE_OCCUPANCY.AVAILABLE)}
                    >
                      Available
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${selectedTable.effectiveStatus === TABLE_OCCUPANCY.OCCUPIED ? 'btn-gold' : 'btn-outline'}`}
                      disabled={(selectedTable.activeOrders?.length || 0) > 0}
                      onClick={() => setTableOccupancy(selectedTable.tableNumber, TABLE_OCCUPANCY.OCCUPIED)}
                    >
                      Occupied
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.7rem' }}>
                  <h4 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.12rem', color: 'var(--color-burgundy-dark)' }}>
                    Grouped Table Orders ({selectedTable.allOrders?.length || 0})
                  </h4>
                  <strong style={{ color: 'var(--color-burgundy-dark)' }}>
                    Active Total: {formatCurrency(selectedTable.totalActiveAmount)}
                  </strong>
                </div>

                {(selectedTable.allOrders?.length || 0) === 0 ? (
                  <p style={{ margin: 0, color: 'var(--color-muted)' }}>No orders placed at this table yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {selectedTable.allOrders.map((ord) => (
                      <div key={ord._id} className="card" style={{ padding: '0.85rem 1rem', background: 'var(--color-surface-elevated)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <div>
                            <strong style={{ color: 'var(--color-burgundy-dark)' }}>{ord.orderCode}</strong>
                            <span style={{ marginLeft: 8, fontSize: '0.8rem', color: 'var(--color-muted)' }}>
                              {formatOrderTime(ord.createdAt)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <OrderStatusBadge status={ord.orderStatus} paymentStatus={ord.paymentStatus} />
                            <PaymentStatusBadge status={ord.paymentStatus} />
                          </div>
                        </div>
                        <div style={{ fontSize: '0.86rem', color: 'var(--color-charcoal-soft)' }}>
                          {ord.items.map((i) => `${i.productName} × ${i.quantity}`).join(' • ')}
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                          <span>{ord.paymentMethod} • <strong>{formatCurrency(ord.totalAmount)}</strong></span>
                          {ord.paymentStatus === 'PENDING' && ord.orderStatus !== 'CANCELLED' ? (
                            <button type="button" className="btn btn-success btn-sm" onClick={() => markOrderPaid(ord._id)}>
                              <CheckCircle2 size={14} /> Mark Paid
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
