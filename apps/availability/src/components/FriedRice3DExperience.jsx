import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown } from 'lucide-react';
import { BRAND } from '../../../../shared/constants/brand.js';
import { createFriedRiceScene } from '../three/friedRiceScene';

gsap.registerPlugin(ScrollTrigger);

export default function FriedRice3DExperience({
  restaurant,
  onProgressChange,
  onWebGLError,
}) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const scrollCueRef = useRef(null);
  const brandLockupRef = useRef(null);

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const canvasEl = canvasRef.current;
    if (!sectionEl || !canvasEl) return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reducedMotion = motionQuery.matches;
    const isMobile = window.innerWidth < 768;

    let controller = null;
    try {
      controller = createFriedRiceScene(canvasEl, { isMobile, reducedMotion });
    } catch (err) {
      if (typeof onWebGLError === 'function') {
        onWebGLError(err);
      }
      return undefined;
    }

    const handleResize = () => {
      controller?.resize();
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    if (reducedMotion) {
      sectionEl.dataset.progress = '1.000';
      if (typeof onProgressChange === 'function') {
        onProgressChange(1);
      }
      return () => {
        window.removeEventListener('resize', handleResize);
        window.removeEventListener('orientationchange', handleResize);
        controller?.dispose();
      };
    }

    const gsapCtx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionEl,
        pin: true,
        pinSpacing: true,
        start: 'top top',
        end: () => `+=${window.innerWidth < 768 ? 1600 : 2250}`,
        scrub: 0.75,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          controller.setScrollProgress(p);
          sectionEl.dataset.progress = p.toFixed(3);

          if (scrollCueRef.current) {
            scrollCueRef.current.style.opacity = Math.max(0, 1 - p * 7).toFixed(3);
          }
          if (brandLockupRef.current) {
            const subtleY = Math.min(14, p * 14);
            brandLockupRef.current.style.transform = `translate3d(0, ${subtleY.toFixed(1)}px, 0)`;
          }
          if (typeof onProgressChange === 'function') {
            onProgressChange(p);
          }
        },
      });
    }, sectionEl);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      gsapCtx.revert();
      controller.dispose();
    };
  }, [onProgressChange, onWebGLError]);

  return (
    <section
      ref={sectionRef}
      data-progress="0.000"
      className="hero-3d-stage"
      aria-label="Altaf Food Court Interactive 3D Chicken Fried Rice Scroll Experience"
    >
      <div className="hero-3d-backdrop-aura" aria-hidden="true" />

      <canvas
        ref={canvasRef}
        className="hero-3d-canvas"
        aria-label="Interactive 3D Chicken Fried Rice Bowl"
      />

      <div className="hero-3d-overlay">
        <div ref={brandLockupRef} className="hero-brand-lockup">
          <h1 className="hero-brand-title">
            <span className="hero-brand-top">ALTAF</span>
            <span className="hero-brand-sub">FOOD COURT</span>
          </h1>
          <p className="hero-brand-tagline">
            {restaurant?.tagline || BRAND.tagline}
          </p>
        </div>

        <div ref={scrollCueRef} className="hero-scroll-cue" aria-hidden="true">
          <span>Scroll to Unleash Flavor</span>
          <ChevronDown size={16} className="hero-scroll-cue__icon" />
        </div>
      </div>
    </section>
  );
}
