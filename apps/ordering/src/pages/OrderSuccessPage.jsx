import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Banknote, QrCode, ArrowRight, XCircle } from 'lucide-react';
import { ORDER_PROGRESS_STEPS } from '../../../../shared/constants/orderStatus.js';
import { PAYMENT_METHODS, PAYMENT_STATUS } from '../../../../shared/constants/payment.js';
import { formatCurrency, formatOrderDateTime, formatTableLabel, resolveImageUrl } from '../../../../shared/utils/formatters.js';
import { API_BASE_URL, apiRequest, createRealtimeSocket } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import CustomerLayout from '../components/CustomerLayout';
import QrCodeDisplay from '../components/QrCodeDisplay';
import { useOrdering } from '../context/OrderingContext';

export default function OrderSuccessPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { lastOrderCode, activeTable, settings } = useOrdering();

  const targetCode = searchParams.get('orderId') || location.state?.order?.orderCode || lastOrderCode;
  const [order, setOrder] = useState(location.state?.order || null);
  const [loading, setLoading] = useState(!location.state?.order);

  useEffect(() => {
    if (!targetCode) {
      setLoading(false);
      return undefined;
    }

    let active = true;
    const fetchOrder = () => {
      apiRequest(`/api/orders/${encodeURIComponent(targetCode)}`)
        .then((data) => { if (active) setOrder(data); })
        .catch(() => {})
        .finally(() => { if (active) setLoading(false); });
    };

    fetchOrder();
    const socket = createRealtimeSocket();
    socket.on('order:updated', (payload) => {
      if (payload?.order?.orderCode === targetCode || payload?.order?._id === order?._id) {
        setOrder(payload.order);
      }
    });
    const pollTimer = window.setInterval(fetchOrder, 10000);

    return () => {
      active = false;
      socket.disconnect();
      window.clearInterval(pollTimer);
    };
  }, [targetCode]);

  const upiUri = useMemo(() => {
    if (!order) return '';
    return `upi://pay?pa=${encodeURIComponent(settings?.upiId || 'altaffoodcourt@upi')}&pn=${encodeURIComponent(settings?.upiMerchantName || 'Altaf Food Court')}&am=${Number(order.totalAmount || 0).toFixed(2)}&cu=INR&tn=${encodeURIComponent(order.orderCode)}`;
  }, [order, settings]);

  if (loading) {
    return (
      <CustomerLayout tableNumber={activeTable} showCartLink={false}>
        <div className="container" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
          <div className="card" style={{ padding: '2rem', maxWidth: 480, margin: '0 auto' }}>Loading order confirmation...</div>
        </div>
      </CustomerLayout>
    );
  }

  if (!order) {
    return (
      <CustomerLayout tableNumber={activeTable} showCartLink={false}>
        <div className="container" style={{ padding: '3rem 1rem' }}>
          <div className="empty-state">
            <h2 className="empty-state__title">Order Not Found</h2>
            <Link to={activeTable ? `/order?table=${activeTable}` : '/'} className="btn btn-primary">Back to Menu</Link>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  const currentIdx = ORDER_PROGRESS_STEPS.indexOf(order.orderStatus);

  return (
    <CustomerLayout tableNumber={order.tableNumber} showCartLink={false}>
      <div className="container" style={{ padding: '1.5rem 1rem 3.5rem' }}>
        <div className="card" style={{ maxWidth: 720, margin: '0 auto', padding: '1.7rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.6rem' }}>
            <BrandLogo size="sm" />
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: '50%',
                background: order.orderStatus === 'CANCELLED' ? 'var(--status-unavailable-bg)' : 'var(--status-available-bg)',
                color: order.orderStatus === 'CANCELLED' ? 'var(--status-unavailable-text)' : 'var(--status-available-text)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: 4,
              }}
            >
              {order.orderStatus === 'CANCELLED' ? <XCircle size={28} /> : <CheckCircle2 size={28} />}
            </div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>
              {order.orderStatus === 'CANCELLED' ? 'Order Cancelled' : 'Order Confirmed'}
            </h1>
            <p style={{ margin: 0, color: 'var(--color-muted)' }}>
              Sent straight to the shared Kitchen Dashboard for {formatTableLabel(order.tableNumber)}.
            </p>
          </div>

          <div className="order-code-spotlight">
            <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(245,235,217,0.82)' }}>
              Order Code • {formatTableLabel(order.tableNumber)}
            </div>
            <div className="order-code-spotlight__code">{order.orderCode}</div>
            <div style={{ fontSize: '0.92rem' }}>
              Total: <strong>{formatCurrency(order.totalAmount)}</strong> • {formatOrderDateTime(order.createdAt)}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', justifyContent: 'center', marginBottom: '1rem' }}>
            <span className="badge badge-burgundy">
              {order.paymentMethod === PAYMENT_METHODS.CASH ? <Banknote size={13} /> : <QrCode size={13} />}
              {order.paymentMethod}
            </span>
            <span className={`badge ${order.paymentStatus === PAYMENT_STATUS.PAID ? 'badge-available' : 'badge-limited'}`}>
              Payment: {order.paymentStatus}
            </span>
            <span className="badge badge-gold">Status: {order.orderStatus}</span>
          </div>

          {order.orderStatus !== 'CANCELLED' ? (
            <div className="order-stepper">
              {ORDER_PROGRESS_STEPS.map((step, idx) => (
                <div
                  key={step}
                  className={`order-step ${idx === currentIdx ? 'order-step--current' : idx < currentIdx ? 'order-step--done' : ''}`}
                >
                  {step}
                </div>
              ))}
            </div>
          ) : null}

          {order.paymentMethod === PAYMENT_METHODS.CASH && order.paymentStatus === PAYMENT_STATUS.PENDING ? (
            <div style={{ padding: '1rem', borderRadius: 'var(--radius-md)', background: 'var(--color-gold-soft)', border: '1px solid rgba(198,151,73,0.55)', color: '#543809', marginBottom: '1rem', display: 'flex', gap: '0.7rem' }}>
              <Clock size={20} style={{ flexShrink: 0 }} />
              <div>
                <strong>Cash Payment Pending — Code {order.orderCode}</strong>
                <div style={{ fontSize: '0.9rem' }}>
                  Please visit the billing counter and provide your order code to complete cash payment.
                </div>
              </div>
            </div>
          ) : null}

          {order.paymentMethod === PAYMENT_METHODS.UPI && order.paymentStatus === PAYMENT_STATUS.PENDING ? (
            <div className="upi-preview-panel">
              <span className="badge badge-limited">Payment Pending • Scan Restaurant UPI QR</span>
              {settings?.upiQrImageUrl ? (
                <img src={resolveImageUrl(settings.upiQrImageUrl, API_BASE_URL)} alt="UPI QR" style={{ width: 168, height: 168, objectFit: 'contain', background: '#fff', padding: 6, borderRadius: 10 }} />
              ) : (
                <QrCodeDisplay value={upiUri} size={164} />
              )}
              <strong>Scan &amp; pay {formatCurrency(order.totalAmount)}</strong>
            </div>
          ) : null}

          <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '1rem', background: 'var(--color-ivory)' }}>
            <h2 style={{ margin: '0 0 0.7rem', fontFamily: 'var(--font-display)', fontSize: '1.12rem', color: 'var(--color-burgundy-dark)' }}>Ordered Items</h2>
            {order.items.map((i, idx) => (
              <div key={`${i.productId}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: 4 }}>
                <span>{i.productName} × {i.quantity} ({formatCurrency(i.unitPrice)} each)</span>
                <strong>{formatCurrency(i.lineTotal)}</strong>
              </div>
            ))}
            <div className="summary-line summary-line--total"><span>Total Amount</span><span>{formatCurrency(order.totalAmount)}</span></div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
            <Link to={`/order?table=${order.tableNumber}&view=menu`} className="btn btn-primary">
              Order More for {formatTableLabel(order.tableNumber)} <ArrowRight size={15} />
            </Link>
            <Link to="/" className="btn btn-outline">Table Hub</Link>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
