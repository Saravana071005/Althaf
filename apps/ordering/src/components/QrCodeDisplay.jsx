import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function QrCodeDisplay({ value, size = 160, alt = 'QR Code' }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    if (!value) return undefined;
    QRCode.toDataURL(value, {
      width: Math.max(size * 2, 280),
      margin: 2,
      color: { dark: '#4D0C17', light: '#FFFFFF' },
    })
      .then((url) => { if (active) setDataUrl(url); })
      .catch(() => {});
    return () => { active = false; };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div style={{ width: size, height: size, background: '#f5ebd9', borderRadius: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#6e1423', fontSize: '0.78rem' }}>
        Generating...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      style={{ width: size, height: size, borderRadius: 10, background: '#fff', padding: 6, border: '1px solid rgba(110, 20, 35, 0.16)' }}
    />
  );
}
