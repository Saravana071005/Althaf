import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X, QrCode, ExternalLink, Users } from 'lucide-react';
import QrCodeDisplay from '../common/QrCodeDisplay';
import { buildTableAbsoluteUrl, buildTableRelativeUrl } from '../../utils/qrGenerator';
import { formatTableLabel } from '../../utils/formatters';
import '../common/CommonModals.css';

export default function DemoQrModal({ open, tables, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="demo-qr-modal-title">
      <div className="modal-card modal-card--lg">
        <div className="modal-header">
          <div className="modal-title-row">
            <span className="modal-icon-circle">
              <QrCode size={18} />
            </span>
            <div>
              <h3 id="demo-qr-modal-title" className="modal-title">
                All 6 Dine-In Table QR Codes (Demo Preview)
              </h3>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <p style={{ marginTop: 0, color: 'var(--color-muted)', fontSize: '0.9rem' }}>
            Scan any table QR code or click <strong>Open Table Menu</strong> to simulate a customer scanning
            that table&apos;s dine-in QR code.
          </p>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '1rem',
            }}
          >
            {tables.map((table) => {
              const absUrl = buildTableAbsoluteUrl(table.tableNumber);
              const relUrl = buildTableRelativeUrl(table.tableNumber);
              return (
                <div
                  key={table.tableNumber}
                  className="card"
                  style={{
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '0.6rem',
                  }}
                >
                  <div style={{ fontWeight: 800, color: 'var(--color-burgundy-dark)' }}>
                    {formatTableLabel(table.tableNumber)}
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.78rem',
                      color: 'var(--color-muted)',
                    }}
                  >
                    <Users size={13} /> Capacity: {table.capacity}
                  </div>
                  <QrCodeDisplay
                    value={absUrl}
                    size={136}
                    alt={`${formatTableLabel(table.tableNumber)} QR Code`}
                  />
                  <code
                    style={{
                      fontSize: '0.74rem',
                      background: 'var(--color-ivory)',
                      padding: '0.2rem 0.5rem',
                      borderRadius: 6,
                      color: 'var(--color-burgundy)',
                    }}
                  >
                    {relUrl}
                  </code>
                  <Link to={relUrl} className="btn btn-primary btn-sm" onClick={onClose}>
                    Open Table Menu
                    <ExternalLink size={13} />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
