import React, { useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Banknote,
  QrCode,
  Utensils,
  ArrowRight,
  XCircle,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import EmptyState from '../../components/common/EmptyState';
import QrCodeDisplay from '../../components/common/QrCodeDisplay';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadges';
import CustomerLayout from '../../components/customer/CustomerLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { buildDemoUpiUri } from '../../utils/qrGenerator';
import {
  formatCurrency,
  formatOrderDateTime,
  formatTableLabel,
} from '../../utils/formatters';
import './CustomerPages.css';

const PROGRESS_STEPS = ['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED'];

export default function OrderSuccessPage() {
  useDocumentTitle('Order Confirmation');
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { orders, lastOrderId, activeTable, settings } = useRestaurant();

  const targetOrderId =
    searchParams.get('orderId') || location.state?.orderId || lastOrderId;

  const order = useMemo(
    () => orders.find((o) => o.id === targetOrderId) || null,
    [orders, targetOrderId]
  );

  const demoUpiUri = useMemo(() => {
    if (!order) return '';
    return buildDemoUpiUri({
      upiId: settings.upiId,
      merchantName: settings.upiMerchantName,
      amount: order.totalAmount,
      orderId: order.id,
    });
  }, [order, settings.upiId, settings.upiMerchantName]);

  if (!order) {
    return (
      <CustomerLayout tableNumber={activeTable} showCartLink={false}>
        <div className="container checkout-shell">
          <EmptyState
            icon={Utensils}
            title="Order details not found"
            description="We could not locate a recent dine-in order in this browser session."
            action={
              <Link
                to={activeTable ? `/order?table=${activeTable}` : '/'}
                className="btn btn-primary"
              >
                Return to Menu
              </Link>
            }
          />
        </div>
      </CustomerLayout>
    );
  }

  const currentStepIdx = PROGRESS_STEPS.indexOf(order.orderStatus);

  return (
    <CustomerLayout tableNumber={order.tableNumber} showCartLink={false}>
      <div className="container checkout-shell">
        <div className="card success-card">
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: '0.65rem',
            }}
          >
            <BrandLogo size="sm" />
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                background:
                  order.orderStatus === 'CANCELLED'
                    ? 'var(--status-unavailable-bg)'
                    : 'var(--status-available-bg)',
                color:
                  order.orderStatus === 'CANCELLED'
                    ? 'var(--status-unavailable-text)'
                    : 'var(--status-available-text)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: '0.35rem',
              }}
            >
              {order.orderStatus === 'CANCELLED' ? (
                <XCircle size={30} />
              ) : (
                <CheckCircle2 size={30} />
              )}
            </div>

            <h1
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: '1.8rem',
                color: 'var(--color-burgundy-dark)',
              }}
            >
              {order.orderStatus === 'CANCELLED'
                ? 'Order Cancelled'
                : 'Thank You! Order Received'}
            </h1>
            <p style={{ margin: 0, color: 'var(--color-muted)', maxWidth: '48ch' }}>
              {order.orderStatus === 'CANCELLED'
                ? 'This order was cancelled by restaurant staff. Please contact the counter if you need assistance.'
                : `Your dine-in order for ${formatTableLabel(order.tableNumber)} has been sent straight to our kitchen.`}
            </p>
          </div>

          <div className="order-code-spotlight">
            <div
              style={{
                fontSize: '0.78rem',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: 'rgba(245, 235, 217, 0.8)',
              }}
            >
              Order Number • {formatTableLabel(order.tableNumber)}
            </div>
            <div className="order-code-spotlight__code">{order.id}</div>
            <div style={{ fontSize: '0.92rem' }}>
              Total Payable: <strong>{formatCurrency(order.totalAmount)}</strong> •{' '}
              {formatOrderDateTime(order.createdAt)}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              justifyContent: 'center',
              marginBottom: '1rem',
            }}
          >
            <span className="badge badge-burgundy">
              {order.paymentMethod === 'CASH' ? <Banknote size={13} /> : <QrCode size={13} />}
              Payment: {order.paymentMethod}
            </span>
            <PaymentStatusBadge status={order.paymentStatus} />
            <OrderStatusBadge status={order.orderStatus} />
          </div>

          {order.orderStatus !== 'CANCELLED' ? (
            <div className="order-stepper" aria-label="Order progress">
              {PROGRESS_STEPS.map((step, idx) => {
                const isDone = idx < currentStepIdx;
                const isCurrent = idx === currentStepIdx;
                return (
                  <div
                    key={step}
                    className={`order-step ${
                      isCurrent ? 'order-step--current' : isDone ? 'order-step--done' : ''
                    }`}
                  >
                    {step}
                  </div>
                );
              })}
            </div>
          ) : null}

          {order.paymentMethod === 'CASH' && order.paymentStatus === 'PENDING' ? (
            <div
              style={{
                padding: '1.05rem 1.15rem',
                borderRadius: 'var(--radius-md)',
                background: 'var(--color-gold-soft)',
                border: '1px solid rgba(198, 151, 73, 0.55)',
                color: '#543809',
                marginBottom: '1.15rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
              }}
            >
              <Clock size={20} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 800, marginBottom: '0.2rem' }}>
                  Cash Payment Pending — Order Code {order.id}
                </div>
                <div style={{ fontSize: '0.92rem' }}>
                  Please visit the billing counter and provide your order code to complete cash
                  payment.
                </div>
              </div>
            </div>
          ) : null}

          {order.paymentMethod === 'UPI' && order.paymentStatus === 'PENDING' ? (
            <div className="upi-preview-panel">
              <span className="badge badge-limited">Payment Pending • Scan Demo UPI QR</span>
              {settings.upiQrImage ? (
                <img
                  src={settings.upiQrImage}
                  alt="Altaf Food Court UPI QR"
                  style={{
                    width: 170,
                    height: 170,
                    objectFit: 'contain',
                    borderRadius: 12,
                    background: '#fff',
                    padding: 6,
                    border: '1px solid var(--color-border-strong)',
                  }}
                />
              ) : (
                <QrCodeDisplay value={demoUpiUri} size={164} alt="Demo UPI QR Code" />
              )}
              <div style={{ fontWeight: 700 }}>
                Scan &amp; pay {formatCurrency(order.totalAmount)} to {settings.upiId}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                Demo notice: Payment remains Pending until confirmed by restaurant billing staff.
              </div>
            </div>
          ) : null}

          <div
            style={{
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem 1.15rem',
              background: 'var(--color-ivory)',
            }}
          >
            <h2
              style={{
                margin: '0 0 0.75rem',
                fontFamily: 'var(--font-display)',
                fontSize: '1.15rem',
                color: 'var(--color-burgundy-dark)',
              }}
            >
              Ordered Dishes
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.92rem',
                  }}
                >
                  <span>
                    {item.name} × <strong>{item.quantity}</strong>{' '}
                    <span style={{ color: 'var(--color-muted)', fontSize: '0.82rem' }}>
                      ({formatCurrency(item.price)} each)
                    </span>
                  </span>
                  <strong>{formatCurrency(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>
            {order.customerNote ? (
              <div
                style={{
                  marginTop: '0.75rem',
                  paddingTop: '0.6rem',
                  borderTop: '1px dashed var(--color-border-strong)',
                  fontSize: '0.84rem',
                  color: 'var(--color-muted)',
                }}
              >
                <strong>Kitchen Note:</strong> {order.customerNote}
              </div>
            ) : null}
            <div className="summary-line summary-line--total" style={{ marginTop: '0.75rem' }}>
              <span>Total Amount</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              justifyContent: 'center',
              marginTop: '1.35rem',
            }}
          >
            <Link
              to={`/order?table=${order.tableNumber}&view=menu`}
              className="btn btn-primary"
            >
              Order More for {formatTableLabel(order.tableNumber)}
              <ArrowRight size={16} />
            </Link>
            <Link to="/" className="btn btn-outline">
              Ecosystem Hub
            </Link>
          </div>
        </div>
      </div>
    </CustomerLayout>
  );
}
