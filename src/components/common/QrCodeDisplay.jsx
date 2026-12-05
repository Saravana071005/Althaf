import React, { useEffect, useState } from 'react';
import { generateQrDataUrl } from '../../utils/qrGenerator';

export default function QrCodeDisplay({ value, size = 200, alt = 'QR Code', className = '' }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    if (!value) return undefined;
    generateQrDataUrl(value, { width: Math.max(size * 2, 280), margin: 2 })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch((err) => console.error('QR generation failed:', err));
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        className={className}
        style={{
          width: size,
          height: size,
          background: '#f5ebd9',
          borderRadius: 12,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#6e1423',
          fontSize: '0.8rem',
          fontWeight: 600,
        }}
      >
        Generating QR...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={alt}
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: '#fff',
        padding: 6,
        border: '1px solid rgba(110, 20, 35, 0.16)',
      }}
    />
  );
}
