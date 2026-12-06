import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Utensils } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function CustomerLayout({
  hasValidSession = false,
  cartCount = 0,
  showCartLink = true,
  children,
}) {
  return (
    <div className="customer-shell">
      <header className="customer-header">
        <div className="container customer-header__inner">
          <Link to={hasValidSession ? '/order' : '/'} aria-label="Altaf Food Court Home">
            <BrandLogo size="sm" />
          </Link>

          <div className="customer-header__right">
            <div className="table-lock-pill">
              <Utensils size={13} aria-hidden="true" />
              <span>Dine-In</span>
              <span className="table-lock-pill__tag">Menu</span>
            </div>

            {showCartLink && hasValidSession ? (
              <Link to="/cart" className="header-cart-btn" aria-label="Open Cart">
                <ShoppingBag size={18} />
                {cartCount > 0 ? <span className="header-cart-btn__badge">{cartCount}</span> : null}
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>
    </div>
  );
}
