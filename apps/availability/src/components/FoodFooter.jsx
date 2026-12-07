import React from 'react';
import { ArrowUp, RefreshCw } from 'lucide-react';
import { BRAND } from '../../../../shared/constants/brand.js';
import { FINAL_CTA_COPY } from '../data/foodProduct';

export default function FoodFooter({ restaurant, onRefresh }) {
  const scrollToExperience = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="food-footer" className="food-footer">
      <div className="container food-footer__inner">
        <div className="food-footer__cta-card">
          <div className="food-footer__copy">
            <span className="badge badge-gold">{FINAL_CTA_COPY.eyebrow}</span>
            <h2 className="food-footer__headline">{FINAL_CTA_COPY.headline}</h2>
            <p className="food-footer__paragraph">{FINAL_CTA_COPY.paragraph}</p>
          </div>

          <div className="food-footer__actions">
            <a href="#availability-section" className="btn btn-primary">
              Explore Menu
            </a>
            <button type="button" className="btn btn-outline" onClick={onRefresh}>
              <RefreshCw size={15} /> Refresh Live Stock
            </button>
            <button type="button" className="btn btn-outline" onClick={scrollToExperience}>
              <ArrowUp size={15} /> Replay 3D Story
            </button>
          </div>
        </div>

        <div className="food-footer__meta">
          <span>
            <strong>{restaurant?.restaurantName || BRAND.name}</strong> •{' '}
            {restaurant?.address || BRAND.defaultAddress}
          </span>
          <span>
            {restaurant?.openingHours || BRAND.defaultHours} •{' '}
            {restaurant?.phone || BRAND.defaultPhone}
          </span>
        </div>
      </div>
    </footer>
  );
}
