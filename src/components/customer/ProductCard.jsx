import React from 'react';
import { Plus, Minus, Ban } from 'lucide-react';
import { AvailabilityBadge, DietIndicator } from '../common/StatusBadges';
import { formatCurrency } from '../../utils/formatters';
import './ProductCard.css';

export default function ProductCard({
  product,
  quantityInCart = 0,
  onAdd,
  onIncrement,
  onDecrement,
}) {
  const isUnavailable = product.stockStatus === 'Unavailable' || product.availability === false;

  return (
    <article className={`menu-card ${isUnavailable ? 'menu-card--unavailable' : ''}`}>
      <div className="menu-card__media">
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          className="menu-card__image"
        />
        <div className="menu-card__media-top">
          <DietIndicator isVeg={product.isVeg} />
          <AvailabilityBadge stockStatus={product.stockStatus} availability={product.availability} />
        </div>
        {isUnavailable ? (
          <div className="menu-card__soldout-overlay">
            <span>Currently Unavailable</span>
          </div>
        ) : null}
      </div>

      <div className="menu-card__body">
        <div className="menu-card__meta">
          <span className="menu-card__category">{product.category}</span>
        </div>
        <h3 className="menu-card__title">{product.name}</h3>
        <p className="menu-card__desc">{product.description}</p>

        <div className="menu-card__footer">
          <div className="menu-card__price">{formatCurrency(product.price)}</div>

          {isUnavailable ? (
            <button type="button" className="btn btn-outline btn-sm" disabled>
              <Ban size={14} />
              Unavailable
            </button>
          ) : quantityInCart > 0 ? (
            <div className="qty-stepper" aria-label={`Quantity for ${product.name}`}>
              <button
                type="button"
                className="qty-stepper__btn"
                onClick={onDecrement}
                aria-label={`Decrease ${product.name}`}
              >
                <Minus size={15} />
              </button>
              <span className="qty-stepper__val">{quantityInCart}</span>
              <button
                type="button"
                className="qty-stepper__btn"
                onClick={onIncrement}
                aria-label={`Increase ${product.name}`}
              >
                <Plus size={15} />
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-primary btn-sm" onClick={onAdd}>
              <Plus size={15} />
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
