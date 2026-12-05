import React, { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import EmptyState from '../../components/common/EmptyState';
import { AvailabilityBadge, DietIndicator } from '../../components/common/StatusBadges';
import CustomerLayout from '../../components/customer/CustomerLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatTableLabel } from '../../utils/formatters';
import './CustomerPages.css';

export default function CartPage() {
  useDocumentTitle('Your Dine-In Cart');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { activeTable, getCartForTable, updateCartQuantity, removeFromCart } = useRestaurant();

  const paramTable = Number(searchParams.get('table'));
  const resolvedTable =
    Number.isInteger(paramTable) && paramTable >= 1 && paramTable <= 6
      ? paramTable
      : activeTable;

  const cartItems = useMemo(
    () => (resolvedTable ? getCartForTable(resolvedTable) : []),
    [resolvedTable, getCartForTable]
  );

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cartItems.reduce((sum, item) => sum + item.subtotal, 0);
  const hasUnavailableItems = cartItems.some((item) => item.isUnavailable);

  if (!resolvedTable) {
    return (
      <CustomerLayout tableNumber={null} showCartLink={false}>
        <div className="container checkout-shell">
          <EmptyState
            icon={ShoppingBag}
            title="No Table Session Found"
            description="Please scan your table's QR code first so your cart stays linked to your dine-in table."
            action={
              <Link to="/" className="btn btn-primary">
                Select a Demo Table QR
              </Link>
            }
          />
        </div>
      </CustomerLayout>
    );
  }

  const menuLink = `/order?table=${resolvedTable}&view=menu`;

  return (
    <CustomerLayout tableNumber={resolvedTable} cartCount={totalItems} showCartLink={false}>
      <div className="container checkout-shell">
        <div className="page-back-bar">
          <div className="page-title-block">
            <h1>Your Dine-In Cart</h1>
            <p>
              Locked to <strong>{formatTableLabel(resolvedTable)}</strong> • Review quantities
              before proceeding to checkout
            </p>
          </div>
          <Link to={menuLink} className="btn btn-outline btn-sm">
            <ArrowLeft size={15} />
            Add More Items
          </Link>
        </div>

        {cartItems.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Your table cart is empty"
            description={`Explore our menu to add fresh dishes for ${formatTableLabel(resolvedTable)}.`}
            action={
              <Link to={menuLink} className="btn btn-primary">
                Browse Menu
              </Link>
            }
          />
        ) : (
          <div className="two-col-layout">
            <div className="cart-items-list">
              {hasUnavailableItems ? (
                <div
                  className="card"
                  style={{
                    padding: '0.95rem 1.1rem',
                    borderColor: 'var(--status-unavailable-border)',
                    background: 'var(--status-unavailable-bg)',
                    color: 'var(--status-unavailable-text)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                  }}
                >
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  One or more dishes in your cart were just marked Unavailable. Please remove them
                  to continue checkout.
                </div>
              ) : null}

              {cartItems.map((item) => (
                <div key={item.productId} className="card cart-row">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="cart-row__img"
                    loading="lazy"
                  />

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.45rem',
                        marginBottom: '0.2rem',
                      }}
                    >
                      <DietIndicator isVeg={item.isVeg} />
                      <h3 className="cart-row__title" style={{ margin: 0 }}>
                        {item.name}
                      </h3>
                    </div>
                    <div className="cart-row__unit">
                      {formatCurrency(item.price)} each • {item.category}
                    </div>
                    {item.isUnavailable ? (
                      <div style={{ marginTop: '0.35rem' }}>
                        <AvailabilityBadge stockStatus="Unavailable" availability={false} />
                      </div>
                    ) : null}
                  </div>

                  <div className="cart-row__actions">
                    <div className="qty-stepper">
                      <button
                        type="button"
                        className="qty-stepper__btn"
                        onClick={() => updateCartQuantity(resolvedTable, item.productId, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <Minus size={14} />
                      </button>
                      <span className="qty-stepper__val">{item.quantity}</span>
                      <button
                        type="button"
                        className="qty-stepper__btn"
                        disabled={item.isUnavailable}
                        onClick={() => updateCartQuantity(resolvedTable, item.productId, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div
                      style={{
                        minWidth: 74,
                        textAlign: 'right',
                        fontWeight: 800,
                        color: 'var(--color-charcoal)',
                      }}
                    >
                      {formatCurrency(item.subtotal)}
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeFromCart(resolvedTable, item.productId)}
                      aria-label={`Remove ${item.name}`}
                      style={{ color: '#b91c1c' }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <aside className="card summary-card">
              <h2>Order Summary</h2>

              <div className="summary-line">
                <span>Service Type</span>
                <span className="badge badge-burgundy">
                  <Lock size={11} /> Dine-In • {formatTableLabel(resolvedTable)}
                </span>
              </div>
              <div className="summary-line">
                <span>Items ({totalItems})</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>
              <div className="summary-line">
                <span>Menu Taxes</span>
                <span>Included</span>
              </div>
              <div className="summary-line summary-line--total">
                <span>Total Payable</span>
                <span>{formatCurrency(totalAmount)}</span>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-lg"
                style={{ width: '100%', marginTop: '1rem' }}
                disabled={hasUnavailableItems}
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout
                <ArrowRight size={18} />
              </button>

              <p
                style={{
                  margin: '0.8rem 0 0',
                  fontSize: '0.78rem',
                  color: 'var(--color-muted)',
                  textAlign: 'center',
                }}
              >
                Dine-in ordering only. Payment options (Cash or UPI) appear on the next step.
              </p>
            </aside>
          </div>
        )}
      </div>
    </CustomerLayout>
  );
}
