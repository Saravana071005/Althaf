/**
 * Generates a unique 4-digit demo order code formatted like "#5612".
 */
export function generateOrderCode(existingOrders = []) {
  const existingSet = new Set(existingOrders.map((order) => String(order.id)));
  let attempts = 0;

  while (attempts < 500) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const code = `#${num}`;
    if (!existingSet.has(code)) {
      return code;
    }
    attempts += 1;
  }

  return `#${Date.now().toString().slice(-4)}`;
}
