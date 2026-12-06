export async function generateUniqueOrderCode(OrderModel) {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `#${num}`;
    const exists = await OrderModel.exists({ orderCode: code });
    if (!exists) return code;
  }
  return `#${Date.now().toString().slice(-5)}`;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
