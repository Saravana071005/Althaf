import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export async function generateQrDataUrl(text, width = 360) {
  return QRCode.toDataURL(text, {
    width,
    margin: 2,
    color: { dark: '#4D0C17', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
}

export async function downloadBrandedTableQrPng({
  tableNumber,
  targetUrl,
  restaurantName = 'ALTAF FOOD COURT',
}) {
  const qrDataUrl = await generateQrDataUrl(targetUrl, 440);
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = qrDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#C69749';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  ctx.fillStyle = '#6E1423';
  ctx.fillRect(24, 24, canvas.width - 48, 136);
  ctx.fillStyle = '#F5EBD9';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(restaurantName, canvas.width / 2, 86);
  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('SCAN FOR DINE-IN MENU & ORDERING', canvas.width / 2, 128);

  const formattedTable = `TABLE ${String(tableNumber).padStart(2, '0')}`;
  ctx.fillStyle = '#231F20';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(formattedTable, canvas.width / 2, 224);
  ctx.fillStyle = '#6F6669';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('Seating Capacity: 4 Members • Dine-In Only', canvas.width / 2, 258);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(100, 286, 440, 440);
  ctx.strokeStyle = 'rgba(110, 20, 35, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(100, 286, 440, 440);
  ctx.drawImage(img, 120, 306, 400, 400);

  ctx.fillStyle = '#6E1423';
  ctx.font = '600 15px sans-serif';
  ctx.fillText(targetUrl, canvas.width / 2, 768);

  const link = document.createElement('a');
  link.download = `altaf-food-court-table-${String(tableNumber).padStart(2, '0')}-qr.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export default function QrCodeDisplay({ value, size = 180, alt = 'QR Code' }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    let active = true;
    if (!value) return undefined;
    generateQrDataUrl(value, Math.max(size * 2, 280))
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [value, size]);

  if (!dataUrl) {
    return (
      <div
        style={{
          width: size,
          height: size,
          background: '#f5ebd9',
          borderRadius: 10,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#6e1423',
          fontSize: '0.78rem',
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
