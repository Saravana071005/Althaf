import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, Eye, ExternalLink, QrCode, Users, X } from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import QrCodeDisplay from '../../components/common/QrCodeDisplay';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  buildTableAbsoluteUrl,
  buildTableRelativeUrl,
  downloadBrandedTableQrPng,
} from '../../utils/qrGenerator';
import { formatTableLabel } from '../../utils/formatters';
import '../../components/common/CommonModals.css';

export default function AdminQrCodesPage() {
  useDocumentTitle('QR Code Management');
  const { tables, settings, showToast } = useRestaurant();
  const [previewTable, setPreviewTable] = useState(null);
  const [printingSingleTable, setPrintingSingleTable] = useState(null);

  const handleDownload = async (tableNumber) => {
    try {
      await downloadBrandedTableQrPng({
        tableNumber,
        targetUrl: buildTableAbsoluteUrl(tableNumber),
        restaurantName: settings.restaurantName,
      });
      showToast(`Downloaded ${formatTableLabel(tableNumber)} QR card PNG.`, 'success');
    } catch (err) {
      showToast('Failed to generate downloadable PNG.', 'error');
    }
  };

  const handlePrintSingle = (tableNumber) => {
    setPrintingSingleTable(tableNumber);
    window.setTimeout(() => {
      window.print();
      setPrintingSingleTable(null);
    }, 120);
  };

  const handlePrintAll = () => {
    setPrintingSingleTable(null);
    window.setTimeout(() => {
      window.print();
    }, 100);
  };

  return (
    <div>
      <div
        className="card no-print"
        style={{
          padding: '1rem 1.2rem',
          marginBottom: '1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
        }}
      >
        <div>
          <strong style={{ color: 'var(--color-burgundy-dark)' }}>
            Table-Specific Dine-In QR Codes (6 Tables)
          </strong>
          <div style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
            Each QR code points directly to its dedicated dine-in URL (`/order?table=1` to `6`).
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={handlePrintAll}>
          <Printer size={16} />
          Print All 6 Table QRs
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '1.15rem',
        }}
      >
        {tables.map((table) => {
          const absUrl = buildTableAbsoluteUrl(table.tableNumber);
          const relUrl = buildTableRelativeUrl(table.tableNumber);
          const hideInPrint =
            printingSingleTable !== null && printingSingleTable !== table.tableNumber;

          return (
            <article
              key={table.tableNumber}
              className={`card ${hideInPrint ? 'no-print' : ''}`}
              style={{
                padding: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '0.7rem',
                borderTop: '4px solid var(--color-burgundy)',
                breakInside: 'avoid',
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--color-gold)', letterSpacing: '0.08em' }}>
                {settings.restaurantName}
              </div>
              <h2
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.4rem',
                  color: 'var(--color-burgundy-dark)',
                }}
              >
                {formatTableLabel(table.tableNumber)} QR
              </h2>
              <div
                style={{
                  fontSize: '0.8rem',
                  color: 'var(--color-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Users size={13} /> Capacity: {table.capacity} Seats • Dine-In Only
              </div>

              <QrCodeDisplay
                value={absUrl}
                size={180}
                alt={`${formatTableLabel(table.tableNumber)} QR Code`}
              />

              <code
                style={{
                  fontSize: '0.78rem',
                  padding: '0.26rem 0.65rem',
                  borderRadius: 6,
                  background: 'var(--color-ivory)',
                  color: 'var(--color-burgundy)',
                  wordBreak: 'break-all',
                }}
              >
                {relUrl}
              </code>

              <div
                className="no-print"
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.5rem',
                  width: '100%',
                  marginTop: '0.35rem',
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setPreviewTable(table)}
                >
                  <Eye size={14} />
                  Preview
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleDownload(table.tableNumber)}
                >
                  <Download size={14} />
                  Download
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handlePrintSingle(table.tableNumber)}
                >
                  <Printer size={14} />
                  Print QR
                </button>
                <Link to={relUrl} className="btn btn-primary btn-sm">
                  Test URL
                  <ExternalLink size={13} />
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {previewTable ? (
        <div className="modal-backdrop no-print" role="dialog" aria-modal="true" aria-labelledby="qr-preview-title">
          <div className="modal-card modal-card--sm">
            <div className="modal-header">
              <div className="modal-title-row">
                <span className="modal-icon-circle">
                  <QrCode size={18} />
                </span>
                <h3 id="qr-preview-title" className="modal-title">
                  {formatTableLabel(previewTable.tableNumber)} Table Tent Preview
                </h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setPreviewTable(null)}
                aria-label="Close QR preview"
              >
                <X size={18} />
              </button>
            </div>

            <div
              className="modal-body"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '0.85rem',
                background: 'var(--color-ivory)',
              }}
            >
              <BrandLogo size="md" />
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.65rem',
                  fontWeight: 800,
                  color: 'var(--color-burgundy-dark)',
                }}
              >
                {formatTableLabel(previewTable.tableNumber)}
              </div>
              <QrCodeDisplay
                value={buildTableAbsoluteUrl(previewTable.tableNumber)}
                size={220}
                alt={`${formatTableLabel(previewTable.tableNumber)} Full Preview`}
              />
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--color-charcoal-soft)' }}>
                Scan with your phone camera to explore today&apos;s menu and order directly to{' '}
                <strong>{formatTableLabel(previewTable.tableNumber)}</strong>.
              </p>
              <code style={{ fontSize: '0.78rem', color: 'var(--color-burgundy)' }}>
                {buildTableAbsoluteUrl(previewTable.tableNumber)}
              </code>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => handleDownload(previewTable.tableNumber)}
              >
                <Download size={15} />
                Download PNG
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const tNum = previewTable.tableNumber;
                  setPreviewTable(null);
                  handlePrintSingle(tNum);
                }}
              >
                <Printer size={15} />
                Print Card
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
