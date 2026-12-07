import React, { Component, Suspense } from 'react';
import { BRAND } from '../../../../shared/constants/brand.js';
import { SEQUENCE_CONFIG } from '../data/foodProduct';
import '../styles/hero.css';

const FoodBowlScroll = React.lazy(() => import('./FoodBowlScroll'));

class HeroErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function HeroLoadingState({ restaurant }) {
  return (
    <section
      id="food-experience"
      className="hero-3d-stage hero-3d-stage--loading"
      aria-label="Loading Altaf Food Court Experience"
    >
      <div className="hero-ambient-lighting" aria-hidden="true" />
      <div className="hero-loader-center">
        <div className="hero-loader-ring" aria-hidden="true" />
        <p className="hero-loader-text">Preparing ALTAF FOOD COURT...</p>
      </div>
      <aside className="hero-glass-panel" aria-label="Brand identity">
        <div className="hero-glass-panel__accent" aria-hidden="true" />
        <h1 className="hero-glass-panel__title">
          <span className="hero-glass-panel__gold">ALTAF</span>
          <span className="hero-glass-panel__sub">FOOD COURT</span>
        </h1>
        <p className="hero-glass-panel__desc">
          {restaurant?.tagline || BRAND.tagline}
        </p>
      </aside>
    </section>
  );
}

function HeroFallbackView({ restaurant }) {
  return (
    <section
      id="food-experience"
      className="hero-3d-stage hero-3d-stage--fallback"
      aria-label="Altaf Food Court Signature Dish"
    >
      <div className="hero-ambient-lighting" aria-hidden="true" />
      <img
        src={SEQUENCE_CONFIG.fallbackImage}
        alt="ALTAF FOOD COURT Signature Chicken Fried Rice"
        className="hero-fallback-full-img"
      />
      <aside className="hero-glass-panel" aria-label="Brand identity">
        <div className="hero-glass-panel__accent" aria-hidden="true" />
        <h1 className="hero-glass-panel__title">
          <span className="hero-glass-panel__gold">ALTAF</span>
          <span className="hero-glass-panel__sub">FOOD COURT</span>
        </h1>
        <p className="hero-glass-panel__desc">
          {restaurant?.tagline || BRAND.tagline}
        </p>
      </aside>
    </section>
  );
}

export default function HeroSection({ restaurant, onProgressChange }) {
  const fallback = <HeroFallbackView restaurant={restaurant} />;

  return (
    <HeroErrorBoundary fallback={fallback}>
      <Suspense fallback={<HeroLoadingState restaurant={restaurant} />}>
        <FoodBowlScroll
          restaurant={restaurant}
          onProgressChange={onProgressChange}
        />
      </Suspense>
    </HeroErrorBoundary>
  );
}
