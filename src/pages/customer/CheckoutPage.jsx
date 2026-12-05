import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  QrCode,
  Lock,
  CheckCircle2,
  AlertCircle,
  Utensils,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import QrCodeDisplay from '../../components/common/QrCodeDisplay';
import CustomerLayout from '../../components/customer/CustomerLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { buildDemoUpiUri } from '../../utils/qrGenerator';
import { formatCurrency, formatTableLabel } from '../../utils/formatters';
import './CustomerPages.css';

export default function CheckoutPage() {
  useDocumentTitle('Dine-In Checkout');
  const navigate = useNavigate();
  const { activeTable, settings, getCartForTable, placeOrder, showToast } = useRestaurant();

  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [customerNote, setCustomerNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const cartItems = useMemo(
    () => (activeTable ? getCartForTable(activeTable) : []),
    [activeTable, getCartForTable]
  );

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  const hasUnavailableItems = cartItems.some((item) => item.isUnavailable);

  const demoUpiUri = useMemo(
    () =>
      buildDemoUpiUri({
        upiId: settings.upiId,
        merchantName: settings.upiMerchantName,
        amount: totalAmount,
      }),
    [settings.upiId, settings.upiMerchantName, totalAmount]
  );

  if (!activeTable || cartItems.length === 0) {
    return (
      <CustomerLayout tableNumber={activeTable} cartCount={0}>
        <div className="container checkout-shell">
          <EmptyState
            icon={Utensils}
            title="Nothing ready for checkout"
            description="Add dishes to your dine-in table cart before proceeding to checkout."
            action={
              <Link
                to={activeTable ? `/order?table=${activeTable}&view=menu` : '/'}
                className="btn btn-primary"
              >
                {activeTable ? `Return to ${formatTableLabel(activeTable)} Menu` : 'Select Table'}
              </Link>
            }
          />
        </div>
      </CustomerLayout>
    );
  }

  const handleConfirmOrder = (e) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const created = placeOrder({
        tableNumber: activeTable,
        paymentMethod,
        customerNote,
      });
      showToast(`Order ${created.id} sent to kitchen!`, 'success');
      navigate(`/order-success?orderId=${encodeURIComponent(created.id)}`, {
        state: { orderId: created.id },
      });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to place order. Please review your cart.');
    }
  };

  return (
    <CustomerLayout tableNumber={activeTable} cartCount={totalItems}>
      <div className="container checkout-shell">
        <div className="page-back-bar">
          <div className="page-title-block">
            <h1>Dine-In Checkout</h1>
            <p>
              Exclusive Dine-In Order for <strong>{formatTableLabel(activeTable)}</strong>
            </p>
          </div>
          <Link to="/cart" className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            Back to Cart
          </Link>
        </div>

        <form onSubmit={handleConfirmOrder} className="two-col-layout">
          <div className="card summary-card">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '1rem',
              }}
            >
              <h2 style={{ margin: 0 }}>Select Payment Method</h2>
              <span className="badge badge-burgundy">
                <Lock size={11} /> Dine-In Only
              </span>
            </div>

            {errorMsg ? (
              <div
                style={{
                  marginBottom: '1rem',
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-sm)',
                  background: '#fee2e2',
                  color: '#b91c1c',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  fontSize: '0.9rem',
                  fontWeight: 600,
                }}
              >
                <AlertCircle size={17} />
                {errorMsg}
              </div>
            ) : null}

            <div className="payment-options-grid">
              <button
                type="button"
                className={`payment-option-card ${
                  paymentMethod === 'CASH' ? 'payment-option-card--selected' : ''
                }`}
                onClick={() => setPaymentMethod('CASH')}
              >
                <span className="payment-option-card__icon">
                  <Banknote size={21} />
                </span>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <strong style={{ color: 'var(--color-burgundy-dark)' }}>
                      Cash at Billing Counter
                    </strong>
                    {paymentMethod === 'CASH' ? (
                      <CheckCircle2 size={18} color="#6e1423" />
                    ) : null}
                  </div>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                    Generates a unique order code (e.g. #5612). Pay cash directly at the billing
                    counter. Initial payment status remains <strong>PENDING</strong>.
                  </p>
                </div>
              </button>

              <button
                type="button"
                className={`payment-option-card ${
                  paymentMethod === 'UPI' ? 'payment-option-card--selected' : ''
                }`}
                onClick={() => setPaymentMethod('UPI')}
              >
                <span className="payment-option-card__icon">
                  <QrCode size={21} />
                </span>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <strong style={{ color: 'var(--color-burgundy-dark)' }}>
                      UPI QR Payment (Demo Placeholder)
                    </strong>
                    {paymentMethod === 'UPI' ? (
                      <CheckCircle2 size={18} color="#6e1423" />
                    ) : null}
                  </div>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                    Scan Altaf Food Court&apos;s UPI QR using any UPI app. Payment status stays{' '}
                    <strong>Payment Pending</strong> until counter confirmation.
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === 'UPI' ? (
              <div className="upi-preview-panel">
                <span className="badge badge-limited">Payment Pending • Demo UPI QR</span>
                {settings.upiQrImage ? (
                  <img
                    src={settings.upiQrImage}
                    alt="Altaf Food Court UPI QR"
                    style={{
                      width: 184,
                      height: 184,
                      objectFit: 'contain',
                      borderRadius: 12,
                      background: '#fff',
                      padding: 6,
                      border: '1px solid var(--color-border-strong)',
                    }}
                  />
                ) : (
                  <QrCodeDisplay
                    value={demoUpiUri}
                    size={176}
                    alt="Altaf Food Court Demo UPI QR"
                  />
                )}
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--color-burgundy-dark)' }}>
                  Payable Amount: {formatCurrency(totalAmount)}
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--color-charcoal-soft)' }}>
                  UPI ID: <strong>{settings.upiId}</strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-muted)', maxWidth: '42ch' }}>
                  Scan using Google Pay, PhonePe, Paytm, or BHIM. Note: Phase 1 demo does not
                  connect to a live payment gateway — staff verifies and marks payment Paid.
                </p>
              </div>
            ) : null}

            <div>
              <label htmlFor="kitchen-note" className="form-label">
                Kitchen / Spice Note (Optional)
              </label>
              <textarea
                id="kitchen-note"
                rows={2}
                className="textarea-field"
                placeholder="E.g. Less spicy, extra lemon wedges, serve starters first..."
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                maxLength={160}
              />
            </div>
          </div>

          <aside className="card summary-card">
            <h2>Order Summary</h2>
            <div className="summary-line" style={{ marginBottom: '0.4rem' }}>
              <span>Table Number</span>
              <strong>{formatTableLabel(activeTable)} (Dine-In)</strong>
            </div>

            <div
              style={{
                borderTop: '1px solid var(--color-border)',
                borderBottom: '1px solid var(--color-border)',
                padding: '0.6rem 0',
                margin: '0.4rem 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
              }}
            >
              {cartItems.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    fontSize: '0.88rem',
                  }}
                >
                  <span>
                    {item.name} × <strong>{item.quantity}</strong>
                  </span>
                  <span style={{ fontWeight: 700 }}>{formatCurrency(item.subtotal)}</span>
                </div>
              ))}
            </div>

            <div className="summary-line summary-line--total">
              <span>Total Amount</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '1rem' }}
              disabled={hasUnavailableItems}
            >
              {paymentMethod === 'CASH'
                ? 'Confirm Cash Order & Get Code'
                : 'Place UPI Order (Payment Pending)'}
            </button>

            <p
              style={{
                margin: '0.75rem 0 0',
                fontSize: '0.78rem',
                color: 'var(--color-muted)',
                textAlign: 'center',
              }}
            >
              Placing an order sends it to the Kitchen Dashboard with Payment Status{' '}
              <strong>PENDING</strong>.
            </p>
          </aside>
        </form>
      </div>
    </CustomerLayout>
  );
}
