import React from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, ArrowRight, Sparkles } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useOrdering } from '../context/OrderingContext';

export default function LandingPage() {
  const { settings, activeTable } = useOrdering();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-ivory)' }}>
      <header className="customer-header">
        <div className="container customer-header__inner">
          <BrandLogo size="sm" subtitle="Dine-In Experience" />
          <div className="table-lock-pill">
            <UtensilsCrossed size={13} />
            <span>Dine-In</span>
            <span className="table-lock-pill__tag">Fresh Kitchen</span>
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="container" style={{ textAlign: 'center', maxWidth: 680 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.34rem 0.85rem',
              borderRadius: 999,
              background: 'rgba(212,175,55,0.16)',
              border: '1px solid rgba(212,175,55,0.45)',
              color: 'var(--color-gold-bright)',
              fontSize: '0.78rem',
              fontWeight: 700,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: '1rem',
            }}
          >
            <Sparkles size={13} /> Table-Side Dine-In Service
          </div>
          <h1
            style={{
              margin: '0 0 0.75rem',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.9rem, 4.2vw, 2.8rem)',
              color: '#ffffff',
            }}
          >
            Welcome to {settings?.restaurantName || 'ALTAF FOOD COURT'}
          </h1>
          <p style={{ margin: '0 auto', maxWidth: '52ch', color: 'rgba(245,235,217,0.9)' }}>
            {settings?.tagline || 'Heritage Spice, Charcoal Grill & Fresh Wok — Served at Your Table'}
          </p>
        </div>
      </section>

      <main className="container" style={{ padding: '2.6rem 1rem 3.5rem', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ maxWidth: 500, width: '100%', padding: '2rem 1.7rem', textAlign: 'center', borderTop: '4px solid var(--color-burgundy)' }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              margin: '0 auto 1rem',
              background: 'var(--color-burgundy-tint)',
              color: 'var(--color-burgundy)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UtensilsCrossed size={26} />
          </div>

          <h2 style={{ margin: '0 0 0.55rem', fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-burgundy-dark)' }}>
            Dine-In QR Ordering
          </h2>
          <p style={{ margin: '0 0 1.25rem', color: 'var(--color-muted)', fontSize: '0.95rem' }}>
            Please scan the QR code placed on your dining table using your phone camera to open our live menu and place your dine-in order.
          </p>

          {activeTable ? (
            <Link to="/order" state={{ skipWelcome: true }} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
              Continue to Menu <ArrowRight size={17} />
            </Link>
          ) : (
            <div style={{ fontSize: '0.84rem', color: 'var(--color-charcoal-soft)', background: 'var(--color-ivory)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-border)' }}>
              {settings?.openingHours || 'Open Daily • Dine-In Only'}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
