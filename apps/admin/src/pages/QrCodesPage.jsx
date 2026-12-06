import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Printer,
  Eye,
  ExternalLink,
  QrCode,
  Users,
  X,
  AlertTriangle,
} from 'lucide-react';
import { formatTableLabel } from '../../../../shared/utils/formatters.js';
import { buildTableOrderUrl, resolveOrderingBaseUrl } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import QrCodeDisplay, { downloadBrandedTableQrPng } from '../components/QrCodeDisplay';
import { useAdmin } from '../context/AdminContext';

const SOURCE_LABELS = {
  env: 'VITE_ORDERING_APP_URL (Authoritative)',
  settings: 'Saved Admin Settings',
  'dev-fallback': 'Local Development Fallback',
  missing: 'Not Configured',
};

export default function QrCodesPage() {
  const { tables, settings, showToast } = useAdmin();
  const [previewTable, setPreviewTable] = useState(null);
  const [printingSingle, setPrintingSingle] = useState(null);

  const {
    baseOrderUrl,
    isValid: hasValidOrderingUrl,
    source: orderingUrlSource,
    errorMessage: orderingUrlError,
  } = resolveOrderingBaseUrl(settings);
  const restaurantName = settings?.restaurantName || 'ALTAF FOOD COURT';

  const handleDownload = async (tableNumber) => {
    const targetUrl = buildTableOrderUrl(baseOrderUrl, tableNumber);
    if (!hasValidOrderingUrl || !targetUrl) {
      showToast(orderingUrlError || 'Ordering Website URL is not configured.', 'error');
      return;
    }
    try {
      await downloadBrandedTableQrPng({
        tableNumber,
        targetUrl,
        restaurantName,
      });
      showToast(`Downloaded ${formatTableLabel(tableNumber)} QR PNG.`, 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to download PNG.', 'error');
    }
  };

  const handlePrintSingle = (tableNumber) => {
    if (!hasValidOrderingUrl || !baseOrderUrl) {
      showToast(orderingUrlError || 'Ordering Website URL is not configured.', 'error');
      return;
    }
    setPrintingSingle(tableNumber);
    window.setTimeout(() => {
      window.print();
      setPrintingSingle(null);
    }, 120);
  };

  const handlePrintAll = () => {
    if (!hasValidOrderingUrl || !baseOrderUrl) {
      showToast(orderingUrlError || 'Ordering Website URL is not configured.', 'error');
      return;
    }
    setPrintingSingle(null);
    window.setTimeout(() => window.print(), 100);
  };

  const handleOpenPreview = (table) => {
    if (!hasValidOrderingUrl || !baseOrderUrl) {
      showToast(orderingUrlError || 'Ordering Website URL is not configured.', 'error');
      return;
    }
    setPreviewTable(table);
  };

  const previewTargetUrl =
    previewTable && hasValidOrderingUrl
      ? buildTableOrderUrl(baseOrderUrl, previewTable.tableNumber)
      : '';

  return (
    <div>
      <div
        className="card no-print"
        style={{
          padding: '1rem 1.2rem',
          marginBottom: '1.2rem',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.85rem',
        }}
      >
        <div>
          <strong style={{ color: 'var(--color-burgundy-dark)' }}>6 Unique Table QR Codes</strong>
          <div style={{ fontSize: '0.84rem', color: 'var(--color-muted)', marginTop: 2 }}>
            Target Ordering Base URL:{' '}
            {hasValidOrderingUrl ? (
              <>
                <code>{baseOrderUrl}</code>{' '}
                <span style={{ fontSize: '0.76rem', fontWeight: 600 }}>
                  ({SOURCE_LABELS[orderingUrlSource]})
                </span>
              </>
            ) : (
              <strong style={{ color: 'var(--status-unavailable-text)' }}>
                Not configured — production QR generation paused
              </strong>
            )}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={!hasValidOrderingUrl}
          onClick={handlePrintAll}
        >
          <Printer size={16} /> Print All 6 Table QRs
        </button>
      </div>

      {!hasValidOrderingUrl ? (
        <div
          role="alert"
          className="card no-print"
          style={{
            padding: '1.1rem 1.25rem',
            marginBottom: '1.2rem',
            background: 'var(--status-unavailable-bg)',
            border: '1px solid var(--status-unavailable-border)',
            color: 'var(--status-unavailable-text)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '1rem' }}>
            <AlertTriangle size={18} />
            Admin Configuration Error: Ordering Website URL Required
          </div>
          <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5 }}>{orderingUrlError}</p>
          <div style={{ fontSize: '0.82rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem' }}>
            <span>
              Expected example: <code>VITE_ORDERING_APP_URL=https://your-ordering-domain.vercel.app</code>
            </span>
            <Link to="/settings" className="btn btn-outline btn-sm">
              Open Admin Settings
            </Link>
          </div>
        </div>
      ) : import.meta.env.PROD && orderingUrlSource !== 'env' ? (
        <div
          className="card no-print"
          style={{
            padding: '0.85rem 1.15rem',
            marginBottom: '1.1rem',
            background: 'var(--status-limited-bg)',
            border: '1px solid var(--status-limited-border)',
            color: 'var(--status-limited-text)',
            fontSize: '0.84rem',
          }}
        >
          <strong>Recommendation:</strong> Set <code>VITE_ORDERING_APP_URL</code> in your Vercel Admin
          environment variables so production Table QR generation cannot be affected by saved database settings.
        </div>
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.15rem' }}>
        {tables.map((table) => {
          const targetUrl = hasValidOrderingUrl
            ? buildTableOrderUrl(baseOrderUrl, table.tableNumber)
            : '';
          const hideInPrint = printingSingle !== null && printingSingle !== table.tableNumber;

          return (
            <article
              key={table.tableNumber}
              className={`card ${hideInPrint ? 'no-print' : ''}`}
              style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.7rem', borderTop: '4px solid var(--color-burgundy)', breakInside: 'avoid' }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-gold)', letterSpacing: '0.08em' }}>
                {restaurantName}
              </div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.4rem', color: 'var(--color-burgundy-dark)' }}>
                {formatTableLabel(table.tableNumber)} QR
              </h2>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Users size={13} /> {table.capacity} Members • Dine-In Only
              </div>

              {hasValidOrderingUrl ? (
                <QrCodeDisplay value={targetUrl} size={180} alt={`${formatTableLabel(table.tableNumber)} QR`} />
              ) : (
                <div
                  style={{
                    width: 180,
                    height: 180,
                    borderRadius: 10,
                    border: '1px dashed var(--status-unavailable-border)',
                    background: 'var(--status-unavailable-bg)',
                    color: 'var(--status-unavailable-text)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '0.9rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    gap: 6,
                  }}
                >
                  <AlertTriangle size={22} />
                  <span>QR Disabled Until Ordering URL Is Set</span>
                </div>
              )}

              <code style={{ fontSize: '0.74rem', padding: '0.24rem 0.6rem', borderRadius: 6, background: 'var(--color-ivory)', color: 'var(--color-burgundy)', wordBreak: 'break-all' }}>
                {hasValidOrderingUrl ? targetUrl : 'Missing production VITE_ORDERING_APP_URL'}
              </code>

              <div className="no-print" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', width: '100%', marginTop: 4 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={!hasValidOrderingUrl}
                  onClick={() => handleOpenPreview(table)}
                >
                  <Eye size={14} /> Preview
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={!hasValidOrderingUrl}
                  onClick={() => handleDownload(table.tableNumber)}
                >
                  <Download size={14} /> Download
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={!hasValidOrderingUrl}
                  onClick={() => handlePrintSingle(table.tableNumber)}
                >
                  <Printer size={14} /> Print QR
                </button>
                {hasValidOrderingUrl ? (
                  <a href={targetUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                    Open Site <ExternalLink size={13} />
                  </a>
                ) : (
                  <button type="button" className="btn btn-primary btn-sm" disabled>
                    Open Site <ExternalLink size={13} />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {previewTable && hasValidOrderingUrl ? (
        <div className="modal-backdrop no-print" role="dialog" aria-modal="true">
          <div className="modal-card modal-card--sm">
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="modal-icon-circle"><QrCode size={18} /></span>
                <h3 className="modal-title">{formatTableLabel(previewTable.tableNumber)} Table Tent</h3>
              </div>
              <button type="button" className="modal-close-btn" onClick={() => setPreviewTable(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '0.85rem', background: 'var(--color-ivory)' }}>
              <BrandLogo size="md" />
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: 'var(--color-burgundy-dark)' }}>
                {formatTableLabel(previewTable.tableNumber)}
              </div>
              <QrCodeDisplay
                value={previewTargetUrl}
                size={220}
                alt={`${formatTableLabel(previewTable.tableNumber)} QR Preview`}
              />
              <code style={{ fontSize: '0.78rem', color: 'var(--color-burgundy)', wordBreak: 'break-all' }}>
                {previewTargetUrl}
              </code>
            </div>
            <div className="modal-footer" style={{ flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-outline" onClick={() => handleDownload(previewTable.tableNumber)}>
                <Download size={15} /> Download PNG
              </button>
              <a href={previewTargetUrl} target="_blank" rel="noreferrer" className="btn btn-outline">
                Open Site <ExternalLink size={14} />
              </a>
              <button type="button" className="btn btn-primary" onClick={() => { const t = previewTable.tableNumber; setPreviewTable(null); handlePrintSingle(t); }}>
                <Printer size={15} /> Print Card
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
