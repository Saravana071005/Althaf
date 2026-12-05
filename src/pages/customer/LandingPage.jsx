import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  QrCode,
  ShieldCheck,
  Store,
  ArrowRight,
  Users,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import QrCodeDisplay from '../../components/common/QrCodeDisplay';
import DemoQrModal from '../../components/customer/DemoQrModal';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { buildTableAbsoluteUrl, buildTableRelativeUrl } from '../../utils/qrGenerator';
import { formatTableLabel } from '../../utils/formatters';
import './CustomerPages.css';

export default function LandingPage() {
  useDocumentTitle('Welcome & Ecosystem Hub');
  const { tables, settings } = useRestaurant();
  const [qrModalOpen, setQrModalOpen] = useState(false);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="customer-header">
        <div className="container customer-header__inner">
          <BrandLogo size="sm" />
          <div className="customer-header__right">
            <Link to="/availability" className="btn btn-outline btn-sm">
              <Store size={15} />
              Live Availability
            </Link>
            <Link to="/admin" className="btn btn-primary btn-sm">
              <ShieldCheck size={15} />
              Admin &amp; Kitchen
            </Link>
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="container landing-hero__grid">
          <div>
            <div className="landing-eyebrow">
              <Sparkles size={14} />
              Smart Restaurant Ecosystem • Phase 1 Frontend
            </div>
            <h1 className="landing-title">
              Dining Crafted with Heritage &amp; Precision
            </h1>
            <p className="landing-subtitle">
              {settings.tagline}. Explore our three interconnected platforms: table-locked
              QR dine-in ordering, Owner Admin &amp; Chef Kitchen orchestration, and our
              live public food availability portal.
            </p>
            <div className="landing-hero__actions">
              <button
                type="button"
                className="btn btn-gold btn-lg"
                onClick={() => setQrModalOpen(true)}
              >
                <QrCode size={19} />
                Preview All 6 Table QRs
              </button>
              <Link to="/order?table=1" className="btn btn-secondary btn-lg">
                Start Demo at Table 01
                <ArrowRight size={18} />
              </Link>
            </div>
          </div>

          <aside className="landing-hero__panel">
            <h2>Switch Between the 3 Platforms</h2>
            <div className="platform-links-stack">
              <Link to="/order?table=3" className="platform-entry-card">
                <div className="platform-entry-card__left">
                  <span className="platform-entry-card__icon">
                    <QrCode size={20} />
                  </span>
                  <div>
                    <div className="platform-entry-card__title">
                      1. Customer QR Dine-In Ordering
                    </div>
                    <div className="platform-entry-card__desc">
                      Scan table QR, browse menu, order via Cash or UPI
                    </div>
                  </div>
                </div>
                <ArrowRight size={17} color="#6e1423" />
              </Link>

              <Link to="/admin" className="platform-entry-card">
                <div className="platform-entry-card__left">
                  <span className="platform-entry-card__icon">
                    <ShieldCheck size={20} />
                  </span>
                  <div>
                    <div className="platform-entry-card__title">
                      2. Owner Admin &amp; Chef Kitchen
                    </div>
                    <div className="platform-entry-card__desc">
                      Manage menu, prices, stock, tables, billing &amp; KDS
                    </div>
                  </div>
                </div>
                <ArrowRight size={17} color="#6e1423" />
              </Link>

              <Link to="/availability" className="platform-entry-card">
                <div className="platform-entry-card__left">
                  <span className="platform-entry-card__icon">
                    <Store size={20} />
                  </span>
                  <div>
                    <div className="platform-entry-card__title">
                      3. Public Food Availability Portal
                    </div>
                    <div className="platform-entry-card__desc">
                      Live dish stock &amp; 2 KM radius check before visiting
                    </div>
                  </div>
                </div>
                <ArrowRight size={17} color="#6e1423" />
              </Link>
            </div>
          </aside>
        </div>
      </section>

      <section className="landing-section">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <h2>Simulate Scanning a Table QR Code</h2>
              <p>
                Each of the 6 dining tables has a unique QR URL locking the customer&apos;s
                session strictly to that table.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setQrModalOpen(true)}
            >
              <QrCode size={15} />
              Open Full QR Preview Modal
            </button>
          </div>

          <div className="table-qr-grid">
            {tables.map((table) => {
              const absUrl = buildTableAbsoluteUrl(table.tableNumber);
              const relUrl = buildTableRelativeUrl(table.tableNumber);
              const statusCls =
                table.effectiveStatus === 'Available'
                  ? 'badge-available'
                  : table.effectiveStatus === 'Occupied'
                    ? 'badge-gold'
                    : 'badge-burgundy';

              return (
                <div key={table.tableNumber} className="card table-launcher-card">
                  <div className="table-launcher-card__top">
                    <span className="table-launcher-card__title">
                      {formatTableLabel(table.tableNumber)}
                    </span>
                    <span className={`badge ${statusCls}`}>{table.effectiveStatus}</span>
                  </div>

                  <div className="table-launcher-card__seats">
                    <Users size={14} /> Capacity: {table.capacity} Seats
                  </div>

                  <QrCodeDisplay
                    value={absUrl}
                    size={132}
                    alt={`${formatTableLabel(table.tableNumber)} QR Code`}
                  />

                  <code
                    style={{
                      fontSize: '0.75rem',
                      padding: '0.2rem 0.55rem',
                      borderRadius: 6,
                      background: 'var(--color-ivory)',
                      color: 'var(--color-burgundy)',
                    }}
                  >
                    {relUrl}
                  </code>

                  <Link
                    to={relUrl}
                    className="btn btn-primary btn-sm"
                    style={{ width: '100%' }}
                  >
                    Simulate QR Scan
                    <ExternalLink size={14} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer
        style={{
          marginTop: 'auto',
          borderTop: '1px solid var(--color-border)',
          background: 'var(--color-surface)',
          padding: '1.35rem 0',
          fontSize: '0.84rem',
          color: 'var(--color-muted)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '0.75rem',
          }}
        >
          <span>
            <strong>{settings.restaurantName}</strong> • {settings.address}
          </span>
          <span>
            Phase 1 Frontend Prototype • LocalStorage Demo Persistence (Single Browser)
          </span>
        </div>
      </footer>

      <DemoQrModal open={qrModalOpen} tables={tables} onClose={() => setQrModalOpen(false)} />
    </div>
  );
}
