export const STORAGE_KEYS = {
  PRODUCTS: 'altaf_fc_products_v1',
  CATEGORIES: 'altaf_fc_categories_v1',
  ORDERS: 'altaf_fc_orders_v1',
  TABLES: 'altaf_fc_tables_v1',
  SETTINGS: 'altaf_fc_settings_v1',
  CARTS: 'altaf_fc_carts_v1',
  ACTIVE_TABLE: 'altaf_fc_active_table_v1',
  LAST_ORDER_ID: 'altaf_fc_last_order_id_v1',
  ADMIN_SESSION: 'altaf_fc_admin_session_v1',
};

export function readStorage(key, fallbackValue) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallbackValue;
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[Storage] Failed reading key "${key}":`, error);
    return fallbackValue;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`[Storage] Failed writing key "${key}":`, error);
    return false;
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.warn(`[Storage] Failed removing key "${key}":`, error);
  }
}

/**
 * Compress an uploaded image file to a compact JPEG data URL for reliable LocalStorage persistence
 * and immediate browser preview without external cloud storage.
 */
export function compressImageFile(file, maxDimension = 540, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
