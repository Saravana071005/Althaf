import React, { Component, Suspense, useCallback, useMemo, useState } from 'react';
import bowlImage from '../assets/chicken-fried-rice-bowl.jpg';
import { BRAND } from '../../../../shared/constants/brand.js';
import '../styles/hero.css';

const FriedRice3DExperience = React.lazy(() => import('./FriedRice3DExperience'));

function detectWebGLSupport() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext('webgl2') ||
          testCanvas.getContext('webgl') ||
          testCanvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class Hero3DErrorBoundary extends Component {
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
      className="hero-3d-stage hero-3d-stage--loading"
      aria-label="Loading Altaf Food Court 3D Experience"
    >
      <div className="hero-3d-backdrop-aura" aria-hidden="true" />
      <div className="hero-loader-center">
        <div className="hero-loader-ring" aria-hidden="true" />
        <p className="hero-loader-text">Preparing Culinary 3D Experience...</p>
      </div>
      <div className="hero-3d-overlay">
        <div className="hero-brand-lockup">
          <h1 className="hero-brand-title">
            <span className="hero-brand-top">ALTAF</span>
            <span className="hero-brand-sub">FOOD COURT</span>
          </h1>
          <p className="hero-brand-tagline">
            {restaurant?.tagline || BRAND.tagline}
          </p>
        </div>
      </div>
    </section>
  );
}

function WebGLFallbackHero({ restaurant }) {
  return (
    <section
      className="hero-3d-stage hero-3d-stage--fallback"
      aria-label="Altaf Food Court Signature Bowl"
    >
      <div className="hero-3d-backdrop-aura" aria-hidden="true" />
      <div className="hero-fallback-bowl">
        <img
          src={bowlImage}
          alt="Chicken Fried Rice in a matte-black ceramic bowl"
          width={682}
          height={1024}
          decoding="async"
          className="hero-fallback-bowl__img"
        />
      </div>
      <div className="hero-3d-overlay">
        <div className="hero-brand-lockup">
          <h1 className="hero-brand-title">
            <span className="hero-brand-top">ALTAF</span>
            <span className="hero-brand-sub">FOOD COURT</span>
          </h1>
          <p className="hero-brand-tagline">
            {restaurant?.tagline || BRAND.tagline}
          </p>
        </div>
      </div>
    </section>
  );
}

export default function HeroSection({ restaurant, onProgressChange }) {
  const [webglFailed, setWebglFailed] = useState(false);
  const canUseWebGL = useMemo(() => detectWebGLSupport(), []);

  const handleWebGLError = useCallback(() => {
    setWebglFailed(true);
    if (typeof onProgressChange === 'function') {
      onProgressChange(1);
    }
  }, [onProgressChange]);

  const fallbackView = <WebGLFallbackHero restaurant={restaurant} />;

  if (!canUseWebGL || webglFailed) {
    return fallbackView;
  }

  return (
    <Hero3DErrorBoundary fallback={fallbackView}>
      <Suspense fallback={<HeroLoadingState restaurant={restaurant} />}>
        <FriedRice3DExperience
          restaurant={restaurant}
          onProgressChange={onProgressChange}
          onWebGLError={handleWebGLError}
        />
      </Suspense>
    </Hero3DErrorBoundary>
  );
}
