import React from 'react';
import { UtensilsCrossed } from 'lucide-react';

export default function BrandLogo({ size = 'sm', subtitle = '' }) {
  return (
    <div className={`brand-logo brand-logo--${size}`}>
      <span className="brand-logo__crest" aria-hidden="true">
        <UtensilsCrossed className="brand-logo__icon" />
      </span>
      <span className="brand-logo__text">
        <span className="brand-logo__top">ALTAF</span>
        <span className="brand-logo__bottom">FOOD COURT</span>
        {subtitle ? <span className="brand-logo__subtitle">{subtitle}</span> : null}
      </span>
    </div>
  );
}
