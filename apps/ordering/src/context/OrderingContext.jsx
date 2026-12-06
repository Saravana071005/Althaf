import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AVAILABILITY } from '../../../../shared/constants/availability.js';
import { TABLE_COUNT } from '../../../../shared/constants/tables.js';
import { apiRequest, createRealtimeSocket } from '../api/client';

const OrderingContext = createContext(null);

const CARTS_KEY = 'altaf_ordering_carts_v2';
const ACTIVE_TABLE_KEY = 'altaf_ordering_active_table_v2';
const LAST_ORDER_KEY = 'altaf_ordering_last_order_v2';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function OrderingProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [cartsByTable, setCartsByTable] = useState(() => readJson(CARTS_KEY, {}));
  const [activeTable, setActiveTable] = useState(() => readJson(ACTIVE_TABLE_KEY, null));
  const [lastOrderCode, setLastOrderCode] = useState(() => readJson(LAST_ORDER_KEY, ''));
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(CARTS_KEY, JSON.stringify(cartsByTable)); } catch {}
  }, [cartsByTable]);

  useEffect(() => {
    try { window.localStorage.setItem(ACTIVE_TABLE_KEY, JSON.stringify(activeTable)); } catch {}
  }, [activeTable]);

  useEffect(() => {
    try { window.localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(lastOrderCode)); } catch {}
  }, [lastOrderCode]);

  const loadSharedMenuData = useCallback(async () => {
    try {
      setApiError('');
      const [prods, cats, tbls, sett] = await Promise.all([
        apiRequest('/api/products'),
        apiRequest('/api/categories'),
        apiRequest('/api/tables'),
        apiRequest('/api/settings'),
      ]);
      setProducts(prods);
      setCategories(cats);
      setTables(tbls);
      setSettings(sett);
    } catch (err) {
      setApiError(err.message || 'Unable to connect to Altaf Food Court backend API.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSharedMenuData();
    const socket = createRealtimeSocket();
    socket.on('menu:updated', () => apiRequest('/api/products').then(setProducts).catch(() => {}));
    socket.on('categories:updated', () => apiRequest('/api/categories').then(setCategories).catch(() => {}));
    socket.on('table:updated', () => apiRequest('/api/tables').then(setTables).catch(() => {}));
    socket.on('settings:updated', () => apiRequest('/api/settings').then(setSettings).catch(() => {}));
    const pollTimer = window.setInterval(() => {
      apiRequest('/api/products').then(setProducts).catch(() => {});
    }, 20000);
    return () => {
      socket.disconnect();
      window.clearInterval(pollTimer);
    };
  }, [loadSharedMenuData]);

  const lockTableFromQr = useCallback((tableNum) => {
    const parsed = Number(tableNum);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > TABLE_COUNT) return false;
    setActiveTable(parsed);
    return true;
  }, []);

  const getCartForTable = useCallback(
    (tableNumber) => {
      const key = String(tableNumber || '');
      const entries = cartsByTable[key] || [];
      return entries
        .map((entry) => {
          const live = products.find((p) => p._id === entry.productMongoId || p.productId === entry.productId);
          if (!live) return null;
          const isUnavailable = live.availability === AVAILABILITY.UNAVAILABLE;
          return {
            productMongoId: live._id,
            productId: live.productId,
            productName: live.productName,
            price: Number(live.price),
            imageUrl: live.imageUrl,
            categoryName: live.categoryId?.name || '',
            isVeg: live.isVeg,
            availability: live.availability,
            isUnavailable,
            quantity: entry.quantity,
            subtotal: Number(live.price) * entry.quantity,
          };
        })
        .filter(Boolean);
    },
    [cartsByTable, products]
  );

  const addToCart = useCallback(
    (tableNumber, product) => {
      if (!tableNumber) return false;
      if (product.availability === AVAILABILITY.UNAVAILABLE) {
        showToast(`${product.productName} is currently unavailable.`, 'warning');
        return false;
      }

      const key = String(tableNumber);
      setCartsByTable((prev) => {
        const current = prev[key] || [];
        const existingIdx = current.findIndex((i) => i.productMongoId === product._id);
        const updated =
          existingIdx >= 0
            ? current.map((i, idx) => (idx === existingIdx ? { ...i, quantity: i.quantity + 1 } : i))
            : [...current, { productMongoId: product._id, productId: product.productId, quantity: 1 }];
        return { ...prev, [key]: updated };
      });
      showToast(`Added ${product.productName} to cart.`, 'success');
      return true;
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((tableNumber, productMongoId, delta) => {
    if (!tableNumber) return;
    const key = String(tableNumber);
    setCartsByTable((prev) => {
      const current = prev[key] || [];
      const updated = current
        .map((i) => (i.productMongoId === productMongoId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
      return { ...prev, [key]: updated };
    });
  }, []);

  const removeFromCart = useCallback(
    (tableNumber, productMongoId) => {
      if (!tableNumber) return;
      const key = String(tableNumber);
      setCartsByTable((prev) => ({
        ...prev,
        [key]: (prev[key] || []).filter((i) => i.productMongoId !== productMongoId),
      }));
      showToast('Item removed from cart.', 'info');
    },
    [showToast]
  );

  const clearCart = useCallback((tableNumber) => {
    if (!tableNumber) return;
    const key = String(tableNumber);
    setCartsByTable((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const placeOrder = useCallback(
    async ({ tableNumber, paymentMethod, customerNote = '' }) => {
      const cart = getCartForTable(tableNumber);
      if (cart.length === 0) throw new Error('Your cart is empty.');

      const order = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          tableNumber: Number(tableNumber),
          paymentMethod,
          customerNote,
          items: cart.map((i) => ({ product: i.productMongoId, quantity: i.quantity })),
        }),
      });

      clearCart(tableNumber);
      setLastOrderCode(order.orderCode);
      loadSharedMenuData();
      return order;
    },
    [clearCart, getCartForTable, loadSharedMenuData]
  );

  const value = useMemo(
    () => ({
      products,
      categories,
      tables,
      settings,
      loading,
      apiError,
      activeTable,
      lastOrderCode,
      toasts,
      dismissToast,
      showToast,
      loadSharedMenuData,
      lockTableFromQr,
      getCartForTable,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      placeOrder,
    }),
    [
      products,
      categories,
      tables,
      settings,
      loading,
      apiError,
      activeTable,
      lastOrderCode,
      toasts,
      dismissToast,
      showToast,
      loadSharedMenuData,
      lockTableFromQr,
      getCartForTable,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      placeOrder,
    ]
  );

  return <OrderingContext.Provider value={value}>{children}</OrderingContext.Provider>;
}

export function useOrdering() {
  const ctx = useContext(OrderingContext);
  if (!ctx) throw new Error('useOrdering must be used inside OrderingProvider');
  return ctx;
}
