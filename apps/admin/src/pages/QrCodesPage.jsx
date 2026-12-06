import React, { useState } from 'react';
import { Download, Printer, Eye, ExternalLink, QrCode, Users, X } from 'lucide-react';
import { formatTableLabel } from '../../../../shared/utils/formatters.js';
import { ORDERING_APP_URL } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import QrCodeDisplay, { downloadBrandedTableQrPng } from '../components/QrCodeDisplay';
import { useAdmin } from '../context/AdminContext';

export default function QrCodesPage() {
  const { tables, settings, showToast } = useAdmin();
  const [previewTable, setPreviewTable] = useState(null);
  const [printingSingle, setPrintingSingle] = useState(null);

  const baseOrderUrl = (settings?.orderingAppUrl || ORDERING_APP_URL).replace(/\/+$/, '');
  const restaurantName = settings?.restaurantName || 'ALTAF FOOD COURT';

  const handleDownload = async (tableNumber) => {
    try {
      await downloadBrandedTableQrPng({
        tableNumber,
        targetUrl: `${baseOrderUrl}/order?table=${tableNumber}`,
        restaurantName,
      });
      showToast(`Downloaded ${formatTableLabel(tableNumber)} QR PNG.`, 'success');
    } catch {
      showToast('Failed to download PNG.', 'error');
    }
  };

  const handlePrintSingle = (tableNumber) => {
    setPrintingSingle(tableNumber);
    window.setTimeout(() => {
      window.print();
      setPrintingSingle(null);
    }, 120);
  };

  return (
    <div>
      <div className="card no-print" style={{ padding: '1rem 1.2rem', marginBottom: '1.2rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.85rem' }}>
        <div>
          <strong style={{ color: 'var(--color-burgundy-dark)' }}>6 Unique Table QR Codes</strong>
          <div style={{ fontSize: '0.84rem', color: 'var(--color-muted)' }}>
            Target Ordering Base URL: <code>{baseOrderUrl}</code> (configurable in Settings)
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { setPrintingSingle(null); window.setTimeout(() => window.print(), 100); }}>
          <Printer size={16} /> Print All 6 Table QRs
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.15rem' }}>
        {tables.map((table) => {
          const targetUrl = `${baseOrderUrl}/order?table=${table.tableNumber}`;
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

              <QrCodeDisplay value={targetUrl} size={180} alt={`${formatTableLabel(table.tableNumber)} QR`} />

              <code style={{ fontSize: '0.74rem', padding: '0.24rem 0.6rem', borderRadius: 6, background: 'var(--color-ivory)', color: 'var(--color-burgundy)', wordBreak: 'break-all' }}>
                {`/order?table=${table.tableNumber}`}
              </code>

              <div className="no-print" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', width: '100%', marginTop: 4 }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setPreviewTable(table)}>
                  <Eye size={14} /> Preview
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleDownload(table.tableNumber)}>
                  <Download size={14} /> Download
                </button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => handlePrintSingle(table.tableNumber)}>
                  <Printer size={14} /> Print QR
                </button>
                <a href={targetUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                  Open Site <ExternalLink size={13} />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {previewTable ? (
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
              <QrCodeDisplay value={`${baseOrderUrl}/order?table=${previewTable.tableNumber}`} size={220} />
              <code style={{ fontSize: '0.78rem', color: 'var(--color-burgundy)', wordBreak: 'break-all' }}>
                {`${baseOrderUrl}/order?table=${previewTable.tableNumber}`}
              </code>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => handleDownload(previewTable.tableNumber)}>
                <Download size={15} /> Download PNG
              </button>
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
