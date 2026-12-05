import React, { useMemo, useState } from 'react';
import { CheckCircle2, Printer, Receipt, Search, X } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import EmptyState from '../../components/common/EmptyState';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadges';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  formatCurrency,
  formatOrderDateTime,
  formatTableLabel,
} from '../../utils/formatters';
import '../../components/common/CommonModals.css';

export default function AdminBillingPage() {
  useDocumentTitle('Billing & Counter Payments');
  const { orders, settings, markOrderPaid } = useRestaurant();

  const [tab, setTab] = useState('pending'); // 'pending' | 'paid' | 'all'
  const [searchQuery, setSearchQuery] = useState('');
  const [billOrder, setBillOrder] = useState(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (order.orderStatus === 'CANCELLED' && tab === 'pending') return false;
      const matchesTab =
        tab === 'all' ||
        (tab === 'pending' && order.paymentStatus === 'PENDING') ||
        (tab === 'paid' && order.paymentStatus === 'PAID');
      const matchesSearch =
        !q ||
        order.id.toLowerCase().includes(q) ||
        formatTableLabel(order.tableNumber).toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [orders, tab, searchQuery]);

  const pendingCashTotal = useMemo(
    () =>
      orders
        .filter(
          (o) =>
            o.paymentStatus === 'PENDING' &&
            o.orderStatus !== 'CANCELLED' &&
            o.paymentMethod === 'CASH'
        )
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
    [orders]
  );

  const pendingUpiTotal = useMemo(
    () =>
      orders
        .filter(
          (o) =>
            o.paymentStatus === 'PENDING' &&
            o.orderStatus !== 'CANCELLED' &&
            o.paymentMethod === 'UPI'
        )
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0),
    [orders]
  );

  return (
    <div>
      <div className="kpi-grid no-print" style={{ marginBottom: '1.2rem' }}>
        <div className="card kpi-card">
          <div className="kpi-card__label">Pending Cash Counter</div>
          <div className="kpi-card__value">{formatCurrency(pendingCashTotal)}</div>
          <div className="kpi-card__sub">Verify order code before marking Paid</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-card__label">Pending UPI Verification</div>
          <div className="kpi-card__value">{formatCurrency(pendingUpiTotal)}</div>
          <div className="kpi-card__sub">Confirm UPI receipt before marking Paid</div>
        </div>
        <div className="card kpi-card">
          <div className="kpi-card__label">Settled Demo Bills</div>
          <div className="kpi-card__value">
            {orders.filter((o) => o.paymentStatus === 'PAID').length}
          </div>
          <div className="kpi-card__sub">Completed payments recorded</div>
        </div>
      </div>

      <div
        className="card no-print"
        style={{
          padding: '1rem 1.15rem',
          marginBottom: '1.2rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
        }}
      >
        <div className="availability-pills">
          <button
            type="button"
            className={`filter-pill ${tab === 'pending' ? 'filter-pill--active' : ''}`}
            onClick={() => setTab('pending')}
          >
            Pending Payments
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'paid' ? 'filter-pill--active' : ''}`}
            onClick={() => setTab('paid')}
          >
            Paid Bills
          </button>
          <button
            type="button"
            className={`filter-pill ${tab === 'all' ? 'filter-pill--active' : ''}`}
            onClick={() => setTab('all')}
          >
            All Orders
          </button>
        </div>

        <div className="search-input-wrap" style={{ maxWidth: 280 }}>
          <Search size={16} className="search-input-wrap__icon" />
          <input
            type="search"
            className="input-field search-input-wrap__input"
            placeholder="Find Order # or Table..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No matching billing records"
          description="Bills matching your selected payment tab and search will appear here."
        />
      ) : (
        <div className="card no-print" style={{ overflow: 'hidden' }}>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Table</th>
                  <th>Ordered Items</th>
                  <th>Total</th>
                  <th>Method</th>
                  <th>Payment Status</th>
                  <th>Kitchen Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <strong>{order.id}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-muted)' }}>
                        {formatOrderDateTime(order.createdAt)}
                      </div>
                    </td>
                    <td>{formatTableLabel(order.tableNumber)}</td>
                    <td style={{ maxWidth: 280 }}>
                      {order.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                    </td>
                    <td>
                      <strong>{formatCurrency(order.totalAmount)}</strong>
                    </td>
                    <td>
                      <span className="badge badge-gold">{order.paymentMethod}</span>
                    </td>
                    <td>
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td>
                      <OrderStatusBadge status={order.orderStatus} />
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.45rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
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
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setBillOrder(order)}
                        >
                          <Printer size={14} />
                          Bill
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {billOrder ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="bill-modal-title">
          <div className="modal-card modal-card--sm">
            <div className="modal-header no-print">
              <h3 id="bill-modal-title" className="modal-title">
                Printable Bill — {billOrder.id}
              </h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setBillOrder(null)}
                aria-label="Close bill modal"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ background: '#ffffff' }}>
              <div style={{ textAlign: 'center', marginBottom: '1rem', paddingBottom: '0.85rem', borderBottom: '1px dashed #ccc' }}>
                <BrandLogo size="sm" />
                <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)', marginTop: 6 }}>
                  {settings.address}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                  Tel: {settings.phone}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                <span>Order Code:</span>
                <strong>{billOrder.id}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
                <span>Table:</span>
                <strong>{formatTableLabel(billOrder.tableNumber)} (Dine-In)</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                <span>Date &amp; Time:</span>
                <span>{formatOrderDateTime(billOrder.createdAt)}</span>
              </div>

              <div style={{ borderTop: '1px dashed #ccc', borderBottom: '1px dashed #ccc', padding: '0.65rem 0', marginBottom: '0.75rem' }}>
                {billOrder.items.map((item, idx) => (
                  <div
                    key={`${item.productId}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.88rem',
                      marginBottom: '0.35rem',
                    }}
                  >
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <strong>{formatCurrency(item.price * item.quantity)}</strong>
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800, color: 'var(--color-burgundy-dark)' }}>
                <span>Total Amount</span>
                <span>{formatCurrency(billOrder.totalAmount)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.7rem', fontSize: '0.84rem' }}>
                <span>Payment: {billOrder.paymentMethod}</span>
                <PaymentStatusBadge status={billOrder.paymentStatus} />
              </div>

              <p style={{ margin: '1rem 0 0', textAlign: 'center', fontSize: '0.76rem', color: 'var(--color-muted)' }}>
                Thank you for dining at ALTAF FOOD COURT! (Demo printable receipt — no thermal printer integration in Phase 1.)
              </p>
            </div>

            <div className="modal-footer no-print">
              {billOrder.paymentStatus === 'PENDING' && billOrder.orderStatus !== 'CANCELLED' ? (
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={() => {
                    markOrderPaid(billOrder.id);
                    setBillOrder((prev) => (prev ? { ...prev, paymentStatus: 'PAID' } : null));
                  }}
                >
                  <CheckCircle2 size={15} />
                  Mark Paid
                </button>
              ) : null}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => window.print()}
              >
                <Printer size={15} />
                Print Bill
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
