import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Trash2, AlertTriangle, Lock } from 'lucide-react';
import { formatCurrency, formatTableLabel, resolveImageUrl } from '../../../../shared/utils/formatters.js';
import { API_BASE_URL } from '../api/client';
import CustomerLayout from '../components/CustomerLayout';
import { AvailabilityBadge } from '../components/ProductCard';
import { useOrdering } from '../context/OrderingContext';

export default function CartPage() {
  const navigate = useNavigate();
  const { activeTable, getCartForTable, updateCartQuantity, removeFromCart } = useOrdering();

  const cartItems = useMemo(
    () => (activeTable ? getCartForTable(activeTable) : []),
    [activeTable, getCartForTable]
  );

  const totalItems = cartItems.reduce((s, i) => s + i.quantity, 0);
  const totalAmount = cartItems.reduce((s, i) => s + i.subtotal, 0);
  const hasUnavailable = cartItems.some((i) => i.isUnavailable);

  if (!activeTable) {
    return (
      <CustomerLayout tableNumber={null} showCartLink={false}>
        <div className="container" style={{ padding: '3rem 1rem' }}>
          <div className="empty-state">
            <h2 className="empty-state__title">No Table Selected</h2>
            <p className="empty-state__desc">Please scan a dining table QR code first.</p>
            <Link to="/" className="btn btn-primary">Select Table QR</Link>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  const menuLink = `/order?table=${activeTable}&view=menu`;

  return (
    <CustomerLayout tableNumber={activeTable} cartCount={totalItems} showCartLink={false}>
      <div className="container" style={{ padding: '1.5rem 1rem 3.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1.2rem' }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>Your Dine-In Cart</h1>
            <p style={{ margin: '0.2rem 0 0', color: 'var(--color-muted)', fontSize: '0.9rem' }}>
              Locked to <strong>{formatTableLabel(activeTable)}</strong>
            </p>
          </div>
          <Link to={menuLink} className="btn btn-outline btn-sm"><ArrowLeft size={15} /> Add More Items</Link>
        </div>

        {cartItems.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon"><ShoppingBag size={26} /></div>
            <h3 className="empty-state__title">Your table cart is empty</h3>
            <p className="empty-state__desc">Browse our dine-in menu to add freshly prepared dishes.</p>
            <Link to={menuLink} className="btn btn-primary">Browse Menu</Link>
          </div>
        ) : (
          <div className="two-col-layout">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {hasUnavailable ? (
                <div className="card" style={{ padding: '0.9rem 1rem', background: 'var(--status-unavailable-bg)', color: 'var(--status-unavailable-text)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <AlertTriangle size={18} /> An item in your cart became UNAVAILABLE in Admin. Remove it to proceed.
                </div>
              ) : null}

              {cartItems.map((item) => (
                <div key={item.productMongoId} className="card cart-row">
                  <img src={resolveImageUrl(item.imageUrl, API_BASE_URL)} alt={item.productName} className="cart-row__img" loading="lazy" />
                  <div>
                    <strong style={{ color: 'var(--color-burgundy-dark)' }}>{item.productName}</strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>
                      {formatCurrency(item.price)} each • {item.categoryName}
                    </div>
                    {item.isUnavailable ? <div style={{ marginTop: 4 }}><AvailabilityBadge availability="UNAVAILABLE" /></div> : null}
                  </div>
                  <div className="cart-row__actions">
                    <div className="qty-stepper">
                      <button type="button" className="qty-stepper__btn" onClick={() => updateCartQuantity(activeTable, item.productMongoId, -1)}><Minus size={14} /></button>
                      <span className="qty-stepper__val">{item.quantity}</span>
                      <button type="button" className="qty-stepper__btn" disabled={item.isUnavailable} onClick={() => updateCartQuantity(activeTable, item.productMongoId, 1)}><Plus size={14} /></button>
                    </div>
                    <strong style={{ minWidth: 70, textAlign: 'right' }}>{formatCurrency(item.subtotal)}</strong>
                    <button type="button" className="btn btn-ghost btn-sm" style={{ color: '#b91c1c' }} onClick={() => removeFromCart(activeTable, item.productMongoId)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="card" style={{ padding: '1.3rem' }}>
              <h2 style={{ margin: '0 0 1rem', fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>Order Summary</h2>
              <div className="summary-line">
                <span>Service Mode</span>
                <span className="badge badge-burgundy"><Lock size={11} /> Dine-In • {formatTableLabel(activeTable)}</span>
              </div>
              <div className="summary-line"><span>Items ({totalItems})</span><span>{formatCurrency(totalAmount)}</span></div>
              <div className="summary-line summary-line--total"><span>Total Payable</span><span>{formatCurrency(totalAmount)}</span></div>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginTop: '1rem' }}
                disabled={hasUnavailable}
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout <ArrowRight size={18} />
              </button>
            </aside>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}
