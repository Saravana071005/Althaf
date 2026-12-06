import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, QrCode, Utensils, CheckCircle2, AlertCircle } from 'lucide-react';
import { PAYMENT_METHODS } from '../../../../shared/constants/payment.js';
import { formatCurrency, resolveImageUrl } from '../../../../shared/utils/formatters.js';
import { API_BASE_URL } from '../api/client';
import CustomerLayout from '../components/CustomerLayout';
import QrCodeDisplay from '../components/QrCodeDisplay';
import { useOrdering } from '../context/OrderingContext';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { activeTable, settings, getCartForTable, placeOrder, showToast } = useOrdering();
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS.CASH);
  const [customerNote, setCustomerNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const cartItems = useMemo(
    () => (activeTable ? getCartForTable(activeTable) : []),
    [activeTable, getCartForTable]
  );

  const totalItems = cartItems.reduce((s, i) => s + i.quantity, 0);
  const totalAmount = cartItems.reduce((s, i) => s + i.subtotal, 0);

  const upiUri = useMemo(() => {
    const id = settings?.upiId || 'altaffoodcourt@upi';
    const name = settings?.upiMerchantName || 'Altaf Food Court';
    return `upi://pay?pa=${encodeURIComponent(id)}&pn=${encodeURIComponent(name)}&am=${totalAmount.toFixed(2)}&cu=INR`;
  }, [settings, totalAmount]);

  if (!activeTable || cartItems.length === 0) {
    return (
      <CustomerLayout hasValidSession={Boolean(activeTable)} cartCount={0}>
        <div className="container" style={{ padding: '3rem 1rem' }}>
          <div className="empty-state">
            <h2 className="empty-state__title">No items in cart</h2>
            {activeTable ? (
              <Link to="/order" state={{ skipWelcome: true }} className="btn btn-primary">
                Return to Menu
              </Link>
            ) : (
              <p className="empty-state__desc">Please scan the QR code placed on your dining table.</p>
            )}
          </div>
        </div>
      </CustomerLayout>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const order = await placeOrder({ tableNumber: activeTable, paymentMethod, customerNote });
      showToast(`Order ${order.orderCode} created!`, 'success');
      navigate(`/order-success?orderId=${encodeURIComponent(order.orderCode)}`, { state: { order } });
    } catch (err) {
      setErrorMsg(err.message || 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CustomerLayout hasValidSession={true} cartCount={totalItems}>
      <div className="container" style={{ padding: '1.5rem 1rem 3.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.2rem' }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>Dine-In Checkout</h1>
            <p style={{ margin: '0.15rem 0 0', color: 'var(--color-muted)', fontSize: '0.9rem' }}>
              Exclusively Dine-In Ordering (No delivery or takeaway)
            </p>
          </div>
          <Link to="/cart" className="btn btn-outline btn-sm"><ArrowLeft size={15} /> Back to Cart</Link>
        </div>

        <form onSubmit={handleSubmit} className="two-col-layout">
          <div className="card" style={{ padding: '1.3rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>Payment Method</h2>
              <span className="badge badge-burgundy"><Utensils size={11} /> Dine-In Only</span>
            </div>

            {errorMsg ? (
              <div style={{ marginBottom: '1rem', padding: '0.8rem', borderRadius: 8, background: '#fee2e2', color: '#b91c1c', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={17} /> {errorMsg}
              </div>
            ) : null}

            <div style={{ display: 'grid', gap: '0.85rem', marginBottom: '1rem' }}>
              <button
                type="button"
                className={`payment-option-card ${paymentMethod === PAYMENT_METHODS.CASH ? 'payment-option-card--selected' : ''}`}
                onClick={() => setPaymentMethod(PAYMENT_METHODS.CASH)}
              >
                <span className="payment-option-card__icon"><Banknote size={20} /></span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: 'var(--color-burgundy-dark)' }}>Cash Payment at Billing Counter</strong>
                    {paymentMethod === PAYMENT_METHODS.CASH ? <CheckCircle2 size={18} color="#6e1423" /> : null}
                  </div>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--color-muted)' }}>
                    Generates a unique order code (e.g. #5612). Payment remains PENDING until verified at billing counter.
                  </p>
                </div>
              </button>

              <button
                type="button"
                className={`payment-option-card ${paymentMethod === PAYMENT_METHODS.UPI ? 'payment-option-card--selected' : ''}`}
                onClick={() => setPaymentMethod(PAYMENT_METHODS.UPI)}
              >
                <span className="payment-option-card__icon"><QrCode size={20} /></span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ color: 'var(--color-burgundy-dark)' }}>UPI QR Payment</strong>
                    {paymentMethod === PAYMENT_METHODS.UPI ? <CheckCircle2 size={18} color="#6e1423" /> : null}
                  </div>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.84rem', color: 'var(--color-muted)' }}>
                    Scan restaurant UPI QR using your UPI app. Payment remains PENDING until staff confirms receipt.
                  </p>
                </div>
              </button>
            </div>

            {paymentMethod === PAYMENT_METHODS.UPI ? (
              <div className="upi-preview-panel">
                <span className="badge badge-limited">Payment Pending • Restaurant UPI QR</span>
                {settings?.upiQrImageUrl ? (
                  <img
                    src={resolveImageUrl(settings.upiQrImageUrl, API_BASE_URL)}
                    alt="Restaurant UPI QR"
                    style={{ width: 176, height: 176, objectFit: 'contain', background: '#fff', padding: 6, borderRadius: 10 }}
                  />
                ) : (
                  <QrCodeDisplay value={upiUri} size={172} alt="UPI QR" />
                )}
                <strong>Pay {formatCurrency(totalAmount)} • UPI ID: {settings?.upiId || 'altaffoodcourt@upi'}</strong>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                  Scan with any UPI app. Staff verifies and marks your order PAID.
                </p>
              </div>
            ) : null}

            <div>
              <label htmlFor="ck-note" className="form-label">Kitchen Note (Optional)</label>
              <textarea
                id="ck-note"
                rows={2}
                className="textarea-field"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="Spice preference or preparation instructions..."
              />
            </div>
          </div>

          <aside className="card" style={{ padding: '1.3rem' }}>
            <h2 style={{ margin: '0 0 1rem', fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>Order Summary</h2>
            <div className="summary-line"><span>Service Mode</span><strong>Dine-In Only</strong></div>
            <div style={{ borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)', padding: '0.6rem 0', margin: '0.4rem 0', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {cartItems.map((i) => (
                <div key={i.productMongoId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <span>{i.productName} × {i.quantity}</span>
                  <strong>{formatCurrency(i.subtotal)}</strong>
                </div>
              ))}
            </div>
            <div className="summary-line summary-line--total"><span>Total Payable</span><span>{formatCurrency(totalAmount)}</span></div>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting} style={{ width: '100%', marginTop: '1rem' }}>
              {submitting
                ? 'Validating & Sending to Kitchen...'
                : paymentMethod === PAYMENT_METHODS.CASH
                  ? 'Confirm Cash Order & Get Code'
                  : 'Place UPI Order (Payment Pending)'}
            </button>
          </aside>
        </form>
      </div>
    </CustomerLayout>
  );
}
