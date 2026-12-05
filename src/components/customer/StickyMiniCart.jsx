import React from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

export default function StickyMiniCart({ itemCount, totalAmount, to = '/cart' }) {
  if (!itemCount || itemCount <= 0) return null;

  return (
    <div className="sticky-mini-cart" role="region" aria-label="Cart summary">
      <div className="sticky-mini-cart__bar">
        <div className="sticky-mini-cart__info">
          <span className="sticky-mini-cart__count">
            {itemCount} {itemCount === 1 ? 'Item' : 'Items'} Added
          </span>
          <span className="sticky-mini-cart__total">{formatCurrency(totalAmount)}</span>
        </div>

        <Link to={to} className="btn btn-gold btn-sm">
          <ShoppingBag size={16} />
          View Cart
          <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}
