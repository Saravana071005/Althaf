import React, { useEffect, useRef } from 'react';
import bowlImage from '../assets/chicken-fried-rice-bowl.jpg';
import { BRAND } from '../../../../shared/constants/brand.js';
import '../styles/hero.css';

// Coordinates (% within centered food stage) keep particles framing the bowl without clipping on narrow screens
const HERO_PARTICLES = [
  { id: 'g1', type: 'grain', x: 18, y: 18, rot: -32, dur: 6.4, delay: 0.1, variant: 'a', size: 15, jiggle: 1.0 },
  { id: 'g2', type: 'grain', x: 78, y: 14, rot: 38, dur: 7.1, delay: 0.4, variant: 'b', size: 14, jiggle: 1.2 },
  { id: 'g3', type: 'grain', x: 13, y: 38, rot: 22, dur: 5.8, delay: 0.7, variant: 'c', size: 13, jiggle: 0.9 },
  { id: 'g4', type: 'grain', x: 86, y: 34, rot: -28, dur: 6.9, delay: 0.3, variant: 'a', size: 14, jiggle: 1.1 },
  { id: 'g5', type: 'grain', x: 26, y: 8, rot: 48, dur: 7.4, delay: 0.9, variant: 'b', size: 12, jiggle: 1.3 },
  { id: 'g6', type: 'grain', x: 71, y: 26, rot: -16, dur: 6.2, delay: 0.5, variant: 'c', size: 13, jiggle: 1.0, desktopOnly: true },
  { id: 'g7', type: 'grain', x: 9, y: 53, rot: -45, dur: 7.8, delay: 1.1, variant: 'a', size: 12, jiggle: 0.8, desktopOnly: true },
  { id: 'g8', type: 'grain', x: 89, y: 50, rot: 31, dur: 6.6, delay: 0.8, variant: 'b', size: 12, jiggle: 0.8, desktopOnly: true },
  { id: 'g9', type: 'grain', x: 63, y: 7, rot: 14, dur: 7.2, delay: 0.2, variant: 'c', size: 13, jiggle: 1.1, desktopOnly: true },
  { id: 's1', type: 'scallion', x: 15, y: 27, rot: -18, dur: 7.6, delay: 0.25, variant: 'b', size: 18, jiggle: 1.15 },
  { id: 's2', type: 'scallion', x: 82, y: 23, rot: 24, dur: 8.1, delay: 0.65, variant: 'a', size: 17, jiggle: 1.2 },
  { id: 's3', type: 'scallion', x: 22, y: 52, rot: 12, dur: 7.0, delay: 1.0, variant: 'c', size: 15, jiggle: 0.9, desktopOnly: true },
  { id: 'c1', type: 'chilli', x: 75, y: 42, rot: -22, dur: 6.5, delay: 0.35, variant: 'c', size: 12, jiggle: 1.1 },
  { id: 'c2', type: 'chilli', x: 23, y: 23, rot: 35, dur: 7.3, delay: 0.85, variant: 'a', size: 11, jiggle: 1.05 },
  { id: 'k1', type: 'carrot', x: 84, y: 45, rot: 18, dur: 6.8, delay: 0.55, variant: 'b', size: 10, jiggle: 0.95, desktopOnly: true },
  { id: 'k2', type: 'carrot', x: 14, y: 46, rot: -14, dur: 7.5, delay: 0.45, variant: 'a', size: 10, jiggle: 0.95 },
  { id: 'p1', type: 'spice', x: 32, y: 14, rot: 0, dur: 5.9, delay: 0.2, variant: 'b', size: 6, jiggle: 1.3 },
  { id: 'p2', type: 'spice', x: 68, y: 12, rot: 0, dur: 6.7, delay: 0.75, variant: 'c', size: 6, jiggle: 1.25, desktopOnly: true },
];

function ParticleGraphic({ id, type, size }) {
  if (type === 'grain') {
    const gradId = `hero-grain-${id}`;
    return (
      <svg width={size} height={Math.round(size * 0.52)} viewBox="0 0 24 12" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde6ad" />
            <stop offset="55%" stopColor="#e5a94c" />
            <stop offset="100%" stopColor="#9e5317" />
          </linearGradient>
        </defs>
        <ellipse cx="12" cy="6" rx="11" ry="4.4" fill={`url(#${gradId})`} />
        <ellipse cx="10" cy="4.3" rx="6.5" ry="1.3" fill="rgba(255,250,232,0.55)" />
      </svg>
    );
  }

  if (type === 'scallion') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" fill="none" stroke="#6ec244" strokeWidth="4.2" />
        <circle cx="12" cy="12" r="7.5" fill="none" stroke="rgba(220,255,175,0.45)" strokeWidth="1.2" />
      </svg>
    );
  }

  if (type === 'chilli') {
    return (
      <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true">
        <rect x="2" y="2" width="14" height="14" rx="4" fill="#d92b1e" />
        <rect x="4" y="4" width="6" height="4" rx="2" fill="rgba(255,180,120,0.42)" />
      </svg>
    );
  }

  if (type === 'carrot') {
    return (
      <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
        <rect x="2" y="2" width="12" height="12" rx="3" fill="#e87a24" />
        <circle cx="6" cy="5.5" r="2.2" fill="rgba(255,214,153,0.45)" />
      </svg>
    );
  }

  return <span className="hero-spice-ember" aria-hidden="true" />;
}

export default function HeroSection({ restaurant }) {
  const heroRef = useRef(null);

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return undefined;

    let rafId = 0;
    let resetTimer = 0;
    let lastScrollY = window.scrollY || 0;

    const updateParallax = () => {
      rafId = 0;
      const scrollY = window.scrollY || 0;
      const clamped = Math.max(0, Math.min(scrollY, 520));
      const delta = Math.max(-18, Math.min(18, scrollY - lastScrollY));
      lastScrollY = scrollY;

      const isMobile = window.innerWidth < 768;
      const scale = isMobile ? 0.35 : 1;

      el.style.setProperty('--hero-parallax-glow', `${(clamped * 0.11 * scale).toFixed(2)}px`);
      el.style.setProperty('--hero-parallax-bowl', `${(clamped * 0.045 * scale).toFixed(2)}px`);
      el.style.setProperty('--hero-parallax-particles', `${(clamped * -0.08 * scale).toFixed(2)}px`);

      if (!isMobile) {
        el.style.setProperty('--hero-jiggle-y', `${(delta * -0.38).toFixed(2)}px`);
        el.style.setProperty('--hero-jiggle-rot', `${(delta * 0.45).toFixed(2)}deg`);

        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          if (heroRef.current) {
            heroRef.current.style.setProperty('--hero-jiggle-y', '0px');
            heroRef.current.style.setProperty('--hero-jiggle-rot', '0deg');
          }
        }, 160);
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(resetTimer);
    };
  }, []);

  return (
    <section
      ref={heroRef}
      className="availability-hero hero-cinema"
      aria-label="Altaf Food Court Signature Hero"
    >
      <div className="hero-cinema__ambient" aria-hidden="true" />

      <div className="container hero-cinema__container">
        <div className="hero-stage">
          <div className="hero-stage__glow" aria-hidden="true" />

          <div className="hero-steam-layer" aria-hidden="true">
            <span className="hero-steam-wisp hero-steam-wisp--1" />
            <span className="hero-steam-wisp hero-steam-wisp--2" />
            <span className="hero-steam-wisp hero-steam-wisp--3 hero-steam-wisp--desktop-only" />
            <span className="hero-steam-wisp hero-steam-wisp--4 hero-steam-wisp--desktop-only" />
          </div>

          <div className="hero-particles-layer" aria-hidden="true">
            {HERO_PARTICLES.map((p) => (
              <div
                key={p.id}
                className={`hero-particle-anchor ${p.desktopOnly ? 'hero-particle--desktop-only' : ''}`}
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  '--jiggle-weight': p.jiggle,
                }}
              >
                <div
                  className={`hero-particle-float hero-particle-float--${p.variant}`}
                  style={{
                    '--float-dur': `${p.dur}s`,
                    '--float-delay': `${p.delay}s`,
                    '--base-rot': `${p.rot}deg`,
                  }}
                >
                  <ParticleGraphic id={p.id} type={p.type} size={p.size} />
                </div>
              </div>
            ))}
          </div>

          <div className="hero-bowl-frame">
            <img
              src={bowlImage}
              alt="Steaming matte-black ceramic bowl of wok-tossed Chicken Fried Rice with floating grains, chicken chunks, and crisp vegetables"
              width={682}
              height={1024}
              decoding="async"
              fetchPriority="high"
              className="hero-bowl-image"
            />
            <div className="hero-bowl-vignette" aria-hidden="true" />
          </div>

          <div className="hero-bowl-reflection" aria-hidden="true" />
        </div>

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
