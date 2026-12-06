import React from 'react';
import { Link } from 'react-router-dom';
import { Lock, QrCode, ShoppingBag } from 'lucide-react';
import { formatTableLabel } from '../../../../shared/utils/formatters.js';
import BrandLogo from './BrandLogo';

export default function CustomerLayout({
  tableNumber,
  cartCount = 0,
  showCartLink = true,
  children,
}) {
  return (
    <div className="customer-shell">
      <header className="customer-header">
        <div className="container customer-header__inner">
          <Link to="/" aria-label="Altaf Food Court Home">
            <BrandLogo size="sm" />
          </Link>

          <div className="customer-header__right">
            {tableNumber ? (
              <div className="table-lock-pill" title="Table locked via scanned QR code">
                <Lock size={13} />
                <span>{formatTableLabel(tableNumber)}</span>
                <span className="table-lock-pill__tag">Dine-In</span>
              </div>
            ) : (
              <Link to="/" className="btn btn-outline btn-sm">
                <QrCode size={15} /> Select Table
              </Link>
            )}

            {showCartLink && tableNumber ? (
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
