import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, Users, ArrowRight, ExternalLink, X } from 'lucide-react';
import { TABLE_COUNT, TABLE_CAPACITY } from '../../../../shared/constants/tables.js';
import { formatTableLabel } from '../../../../shared/utils/formatters.js';
import BrandLogo from '../components/BrandLogo';
import QrCodeDisplay from '../components/QrCodeDisplay';
import { useOrdering } from '../context/OrderingContext';

export default function LandingPage() {
  const { tables, settings, apiError } = useOrdering();
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const tableNums = tables.length > 0 ? tables.map((t) => t.tableNumber) : [1, 2, 3, 4, 5, 6].slice(0, TABLE_COUNT);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="customer-header">
        <div className="container customer-header__inner">
          <BrandLogo size="sm" subtitle="Dine-In QR Ordering" />
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setQrModalOpen(true)}>
            <QrCode size={15} /> Preview All 6 Table QRs
          </button>
        </div>
      </header>

      <section className="landing-hero">
        <div className="container">
          <h1 style={{ margin: '0 0 0.7rem', fontFamily: 'var(--font-display)', fontSize: 'clamp(1.9rem, 4vw, 2.8rem)', color: '#fff' }}>
            Welcome to {settings?.restaurantName || 'ALTAF FOOD COURT'}
          </h1>
          <p style={{ margin: '0 0 1.4rem', maxWidth: '58ch', color: 'rgba(245,235,217,0.88)' }}>
            {settings?.tagline || 'Scan your table QR code to browse our live kitchen menu and order right from your table.'}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            <Link to="/order?table=1" className="btn btn-gold btn-lg">
              Start Dine-In at Table 01 <ArrowRight size={18} />
            </Link>
            <button type="button" className="btn btn-secondary btn-lg" onClick={() => setQrModalOpen(true)}>
              <QrCode size={18} /> View All 6 Table QRs
            </button>
          </div>
        </div>
      </section>

      <main className="container" style={{ padding: '2.2rem 1rem 3.2rem', flex: 1 }}>
        {apiError ? (
          <div className="card" style={{ padding: '1rem', marginBottom: '1.2rem', background: '#fee2e2', color: '#b91c1c', fontWeight: 600 }}>
            Shared Backend Connection Notice: {apiError}
          </div>
        ) : null}

        <div style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ margin: '0 0 0.25rem', fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>
            Scan Your Dining Table QR Code
          </h2>
          <p style={{ margin: 0, color: 'var(--color-muted)', fontSize: '0.92rem' }}>
            Each QR code locks your ordering session to that specific table (4 Members per table).
          </p>
        </div>

        <div className="table-qr-grid">
          {tableNums.map((num) => {
            const rel = `/order?table=${num}`;
            const abs = `${origin}${rel}`;
            return (
              <div key={num} className="card" style={{ padding: '1.2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.65rem' }}>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', color: 'var(--color-burgundy-dark)' }}>
                  {formatTableLabel(num)}
                </strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Users size={13} /> {TABLE_CAPACITY} Members
                </div>
                <QrCodeDisplay value={abs} size={134} alt={`${formatTableLabel(num)} QR`} />
                <code style={{ fontSize: '0.74rem', background: 'var(--color-ivory)', padding: '0.2rem 0.55rem', borderRadius: 6, color: 'var(--color-burgundy)' }}>
                  {rel}
                </code>
                <Link to={rel} className="btn btn-primary btn-sm" style={{ width: '100%' }}>
                  Open Table Menu <ExternalLink size={13} />
                </Link>
              </div>
            );
          })}
        </div>
      </main>

      {qrModalOpen ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card modal-card--lg">
            <div className="modal-header">
              <h3 className="modal-title">All 6 Dine-In Table QR Codes</h3>
              <button type="button" className="modal-close-btn" onClick={() => setQrModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: '0.95rem' }}>
                {tableNums.map((num) => {
                  const rel = `/order?table=${num}`;
                  return (
                    <div key={num} className="card" style={{ padding: '0.95rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <strong style={{ color: 'var(--color-burgundy-dark)' }}>{formatTableLabel(num)}</strong>
                      <QrCodeDisplay value={`${origin}${rel}`} size={130} />
                      <Link to={rel} className="btn btn-primary btn-sm" onClick={() => setQrModalOpen(false)}>
                        Open {formatTableLabel(num)}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
