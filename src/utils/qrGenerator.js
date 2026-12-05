import QRCode from 'qrcode';

export function buildTableRelativeUrl(tableNumber) {
  return `/order?table=${tableNumber}`;
}

export function buildTableAbsoluteUrl(tableNumber) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${buildTableRelativeUrl(tableNumber)}`;
}

export async function generateQrDataUrl(text, options = {}) {
  return QRCode.toDataURL(text, {
    width: options.width || 320,
    margin: options.margin ?? 2,
    color: {
      dark: options.darkColor || '#4D0C17',
      light: options.lightColor || '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
}

export function buildDemoUpiUri({ upiId, merchantName, amount, orderId }) {
  const params = new URLSearchParams({
    pa: upiId || 'altaffoodcourt@demo-upi',
    pn: merchantName || 'Altaf Food Court',
    cu: 'INR',
  });
  if (amount && Number(amount) > 0) {
    params.set('am', Number(amount).toFixed(2));
  }
  if (orderId) {
    params.set('tn', `Demo Dine-In Order ${orderId}`);
  }
  return `upi://pay?${params.toString()}`;
}

export async function downloadBrandedTableQrPng({
  tableNumber,
  targetUrl,
  restaurantName = 'ALTAF FOOD COURT',
}) {
  const qrDataUrl = await generateQrDataUrl(targetUrl, { width: 440, margin: 2 });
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

  // Cream background
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer Gold border
  ctx.strokeStyle = '#C69749';
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

  // Burgundy top banner
  ctx.fillStyle = '#6E1423';
  ctx.fillRect(24, 24, canvas.width - 48, 136);

  ctx.fillStyle = '#F5EBD9';
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(restaurantName, canvas.width / 2, 86);

  ctx.fillStyle = '#D4AF37';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('SCAN FOR DINE-IN MENU & ORDERING', canvas.width / 2, 128);

  // Table badge
  const formattedTable = `TABLE ${String(tableNumber).padStart(2, '0')}`;
  ctx.fillStyle = '#231F20';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(formattedTable, canvas.width / 2, 224);

  ctx.fillStyle = '#6F6669';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('Seating Capacity: 4 Guests • Dine-In Only', canvas.width / 2, 258);

  // White QR container
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(100, 286, 440, 440);
  ctx.strokeStyle = 'rgba(110, 20, 35, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(100, 286, 440, 440);

  ctx.drawImage(img, 120, 306, 400, 400);

  // Footer URL
  ctx.fillStyle = '#6E1423';
  ctx.font = '600 16px sans-serif';
  ctx.fillText(targetUrl, canvas.width / 2, 768);

  const link = document.createElement('a');
  link.download = `altaf-food-court-table-${String(tableNumber).padStart(2, '0')}-qr.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
