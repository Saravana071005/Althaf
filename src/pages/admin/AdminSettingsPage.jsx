import React, { useState } from 'react';
import { Save, Upload, RotateCcw, Info, QrCode } from 'lucide-react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import QrCodeDisplay from '../../components/common/QrCodeDisplay';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { buildDemoUpiUri } from '../../utils/qrGenerator';
import { compressImageFile } from '../../utils/storage';

export default function AdminSettingsPage() {
  useDocumentTitle('Restaurant Settings');
  const { settings, updateSettings, resetDemoData, showToast } = useRestaurant();

  const [form, setForm] = useState({ ...settings });
  const [resetOpen, setResetOpen] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleUpiImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 420, 0.85);
      handleChange('upiQrImage', dataUrl);
      showToast('Custom Demo UPI QR placeholder uploaded.', 'success');
    } catch (err) {
      showToast(err.message || 'Could not process QR image.', 'error');
    }
  };

  const handleSave = (e) => {
    e.preventDefault();
    updateSettings({
      ...form,
      serviceRadiusKm: Number(form.serviceRadiusKm) || 2,
    });
  };

  const previewUpiUri = buildDemoUpiUri({
    upiId: form.upiId,
    merchantName: form.upiMerchantName,
    amount: 240,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', maxWidth: 880 }}>
      <form onSubmit={handleSave} className="card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)' }}>
          Restaurant &amp; Demo UPI Configuration
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <div>
            <label htmlFor="set-name" className="form-label">Restaurant Name</label>
            <input
              id="set-name"
              type="text"
              className="input-field"
              value={form.restaurantName}
              onChange={(e) => handleChange('restaurantName', e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="set-phone" className="form-label">Contact Phone</label>
            <input
              id="set-phone"
              type="text"
              className="input-field"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="set-tagline" className="form-label">Tagline</label>
          <input
            id="set-tagline"
            type="text"
            className="input-field"
            value={form.tagline}
            onChange={(e) => handleChange('tagline', e.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <div>
            <label htmlFor="set-address" className="form-label">Restaurant Address</label>
            <input
              id="set-address"
              type="text"
              className="input-field"
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="set-hours" className="form-label">Opening Hours</label>
            <input
              id="set-hours"
              type="text"
              className="input-field"
              value={form.openingHours}
              onChange={(e) => handleChange('openingHours', e.target.value)}
            />
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)' }} />

        <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'var(--color-burgundy-dark)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <QrCode size={18} />
          Configurable Demo UPI QR Placeholder
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <label htmlFor="set-upi-id" className="form-label">Demo UPI ID</label>
              <input
                id="set-upi-id"
                type="text"
                className="input-field"
                value={form.upiId}
                onChange={(e) => handleChange('upiId', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="set-upi-merchant" className="form-label">Merchant Display Name</label>
              <input
                id="set-upi-merchant"
                type="text"
                className="input-field"
                value={form.upiMerchantName}
                onChange={(e) => handleChange('upiMerchantName', e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} />
                Upload Custom UPI QR Image
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUpiImageUpload}
                  style={{ display: 'none' }}
                />
              </label>
              {form.upiQrImage ? (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => handleChange('upiQrImage', '')}
                >
                  Use Auto-Generated Demo QR
                </button>
              ) : null}
            </div>
          </div>

          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--color-ivory)',
              border: '1px solid var(--color-border)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            {form.upiQrImage ? (
              <img
                src={form.upiQrImage}
                alt="Custom Demo UPI QR Preview"
                style={{ width: 150, height: 150, objectFit: 'contain', background: '#fff', padding: 6, borderRadius: 10 }}
              />
            ) : (
              <QrCodeDisplay value={previewUpiUri} size={150} alt="Auto-generated Demo UPI QR Preview" />
            )}
            <span style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
              Customer Checkout UPI QR Preview
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary">
            <Save size={16} />
            Save Settings
          </button>
        </div>
      </form>

      <section className="card" style={{ padding: '1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
        <div style={{ maxWidth: 560 }}>
          <strong style={{ color: 'var(--color-burgundy-dark)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Info size={16} />
            Phase 1 Frontend Prototype Notice &amp; Demo Reset
          </strong>
          <p style={{ margin: '0.3rem 0 0', fontSize: '0.86rem', color: 'var(--color-muted)' }}>
            Changes persist locally in this browser via <code>localStorage</code> and sync across open tabs in the same browser. Multi-device sync, cloud image storage, and live payment gateways require Phase 2 backend integration.
          </p>
        </div>

        <button type="button" className="btn btn-danger" onClick={() => setResetOpen(true)}>
          <RotateCcw size={16} />
          Reset All Demo Data
        </button>
      </section>

      <ConfirmDialog
        open={resetOpen}
        title="Reset All Demo Data?"
        message="This resets all menu products, prices, categories, tables, orders, and custom UPI settings back to the initial demonstration dataset."
        confirmLabel="Yes, Reset Demo"
        variant="danger"
        onConfirm={() => {
          resetDemoData();
          setResetOpen(false);
        }}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}
