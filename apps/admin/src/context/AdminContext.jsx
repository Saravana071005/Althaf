import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { normalizeOrderStatus, ORDER_STATUS } from '../../../../shared/constants/orderStatus.js';
import {
  apiRequest,
  createRealtimeSocket,
  getAuthToken,
  setAuthToken,
} from '../api/client';

const AdminContext = createContext(null);

const STATUS_PROGRESSION_RANK = {
  [ORDER_STATUS.PENDING]: 1,
  [ORDER_STATUS.ACCEPTED]: 2,
  [ORDER_STATUS.SERVED]: 3,
  [ORDER_STATUS.CANCELLED]: 4,
};

function normalizeIncomingOrder(order) {
  if (!order) return order;
  return {
    ...order,
    orderStatus: normalizeOrderStatus(order.orderStatus, order.paymentStatus),
  };
}

function pickFresherOrder(current, incoming) {
  const next = normalizeIncomingOrder(incoming);
  if (!current) return next;

  const curTime = Date.parse(current.updatedAt || current.createdAt || 0);
  const incTime = Date.parse(next.updatedAt || next.createdAt || 0);
  if (Number.isFinite(curTime) && Number.isFinite(incTime) && incTime !== curTime) {
    return incTime > curTime ? next : current;
  }

  const curPaid = current.paymentStatus === 'PAID' ? 1 : 0;
  const incPaid = next.paymentStatus === 'PAID' ? 1 : 0;
  if (incPaid !== curPaid) {
    return incPaid > curPaid ? next : current;
  }

  const curRank = STATUS_PROGRESSION_RANK[current.orderStatus] || 0;
  const incRank = STATUS_PROGRESSION_RANK[next.orderStatus] || 0;
  return incRank >= curRank ? next : current;
}

function mergeOrdersSnapshot(prevOrders, incomingList) {
  const prevMap = new Map(prevOrders.map((o) => [o._id, o]));
  return incomingList.map((inc) => pickFresherOrder(prevMap.get(inc._id), inc));
}

function upsertSingleOrder(prevOrders, incomingOrder) {
  const next = normalizeIncomingOrder(incomingOrder);
  const idx = prevOrders.findIndex((o) => o._id === next._id);
  if (idx < 0) {
    return [next, ...prevOrders];
  }
  const fresher = pickFresherOrder(prevOrders[idx], next);
  if (fresher === prevOrders[idx]) return prevOrders;
  return prevOrders.map((o, i) => (i === idx ? fresher : o));
}

export function AdminProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [apiError, setApiError] = useState('');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tables, setTables] = useState([]);
  const [settings, setSettings] = useState(null);
  const [health, setHealth] = useState(null);
  const [toasts, setToasts] = useState([]);
  const ordersPollInFlightRef = useRef(false);
  const orderMutationEpochRef = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const fetchHealth = useCallback(async () => {
    try {
      const data = await apiRequest('/api/health');
      setHealth(data);
    } catch (err) {
      setHealth({ status: 'unreachable', dbConnected: false, error: err.message });
    }
  }, []);

  const refreshAllData = useCallback(async () => {
    if (!getAuthToken()) return;
    setLoadingData(true);
    setApiError('');
    try {
      const [prods, cats, ords, tbls, sett, hlth] = await Promise.all([
        apiRequest('/api/products?includeHidden=true'),
        apiRequest('/api/categories'),
        apiRequest('/api/orders'),
        apiRequest('/api/tables'),
        apiRequest('/api/settings'),
        apiRequest('/api/health'),
      ]);
      setProducts(prods);
      setCategories(cats);
      setOrders((prev) => mergeOrdersSnapshot(prev, ords));
      setTables(tbls);
      setSettings(sett);
      setHealth(hlth);
    } catch (err) {
      setApiError(err.message || 'Unable to load restaurant data from shared backend.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Verify existing JWT token on load
  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    fetchHealth();

    if (!token) {
      setAuthChecking(false);
      return undefined;
    }

    apiRequest('/api/auth/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
      })
      .catch(() => {
        if (!active) return;
        setAuthToken('');
        setUser(null);
      })
      .finally(() => {
        if (active) setAuthChecking(false);
      });

    return () => {
      active = false;
    };
  }, [fetchHealth]);

  // Fetch data + subscribe to Socket.IO + 4s HTTP polling fallback once authenticated
  useEffect(() => {
    if (!user) return undefined;
    let mounted = true;
    refreshAllData();

    const socket = createRealtimeSocket();
    const reloadProducts = () =>
      apiRequest('/api/products?includeHidden=true')
        .then((data) => {
          if (mounted) setProducts(data);
        })
        .catch(() => {});
    const reloadCategories = () =>
      apiRequest('/api/categories')
        .then((data) => {
          if (mounted) setCategories(data);
        })
        .catch(() => {});
    const reloadTables = () =>
      apiRequest('/api/tables')
        .then((data) => {
          if (mounted) setTables(data);
        })
        .catch(() => {});
    const reloadOrdersAndTables = async () => {
      if (ordersPollInFlightRef.current) return;
      ordersPollInFlightRef.current = true;
      const startEpoch = orderMutationEpochRef.current;
      try {
        const [ords, tbls] = await Promise.all([
          apiRequest('/api/orders'),
          apiRequest('/api/tables'),
        ]);
        if (!mounted) return;
        // Freshness merge prevents an older poll response from overwriting newer mutations/events
        setOrders((prev) =>
          startEpoch === orderMutationEpochRef.current
            ? mergeOrdersSnapshot(prev, ords)
            : mergeOrdersSnapshot(prev, ords)
        );
        setTables(tbls);
      } catch {
        // retain current state cleanly if a poll fails transiently
      } finally {
        ordersPollInFlightRef.current = false;
      }
    };

    const handleOrderCreated = (payload) => {
      if (payload?.order && mounted) {
        setOrders((prev) => upsertSingleOrder(prev, payload.order));
        reloadTables();
      } else {
        reloadOrdersAndTables();
      }
      showToast('New dine-in order received from customer QR!', 'info');
    };

    const handleOrderUpdated = (payload) => {
      if (payload?.order && mounted) {
        setOrders((prev) => upsertSingleOrder(prev, payload.order));
        reloadTables();
      } else {
        reloadOrdersAndTables();
      }
    };

    const handleSettingsUpdated = () =>
      apiRequest('/api/settings')
        .then((data) => {
          if (mounted) setSettings(data);
        })
        .catch(() => {});

    socket.on('menu:updated', reloadProducts);
    socket.on('categories:updated', reloadCategories);
    socket.on('order:created', handleOrderCreated);
    socket.on('order:updated', handleOrderUpdated);
    socket.on('table:updated', reloadTables);
    socket.on('settings:updated', handleSettingsUpdated);

    // Reliable HTTP polling fallback every 4 seconds (for serverless deployments without persistent Socket.IO)
    let tickCount = 0;
    const pollTimer = window.setInterval(() => {
      tickCount += 1;
      reloadOrdersAndTables();
      if (tickCount % 4 === 0) {
        reloadProducts();
      }
    }, 4000);

    return () => {
      mounted = false;
      socket.off('menu:updated', reloadProducts);
      socket.off('categories:updated', reloadCategories);
      socket.off('order:created', handleOrderCreated);
      socket.off('order:updated', handleOrderUpdated);
      socket.off('table:updated', reloadTables);
      socket.off('settings:updated', handleSettingsUpdated);
      socket.disconnect();
      window.clearInterval(pollTimer);
    };
  }, [user, refreshAllData, showToast]);

  const login = useCallback(async (adminId, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ adminId, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    setAuthToken('');
    setUser(null);
    setProducts([]);
    setOrders([]);
  }, []);

  // Product & Menu Master Control CRUD
  const createProduct = useCallback(
    async (formData) => {
      const created = await apiRequest('/api/products', {
        method: 'POST',
        body: formData,
      });
      setProducts((prev) => [created, ...prev]);
      showToast(`Created "${created.productName}" in shared catalog.`, 'success');
      return created;
    },
    [showToast]
  );

  const updateProduct = useCallback(
    async (id, payloadOrFormData) => {
      const isFormData = payloadOrFormData instanceof FormData;
      const updated = await apiRequest(`/api/products/${id}`, {
        method: 'PUT',
        body: isFormData ? payloadOrFormData : JSON.stringify(payloadOrFormData),
      });
      setProducts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      showToast(`Updated "${updated.productName}" across all platforms.`, 'success');
      return updated;
    },
    [showToast]
  );

  const setProductAvailability = useCallback(
    async (id, availability) => {
      const updated = await apiRequest(`/api/products/${id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ availability }),
      });
      setProducts((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      showToast(`${updated.productName} set to ${availability}.`, 'success');
      return updated;
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    async (id) => {
      await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p._id !== id));
      showToast('Product deleted from shared menu.', 'info');
    },
    [showToast]
  );

  // Category CRUD
  const createCategory = useCallback(
    async (name) => {
      const created = await apiRequest('/api/categories', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
      await apiRequest('/api/categories').then(setCategories);
      showToast(`Category "${created.name}" created.`, 'success');
      return created;
    },
    [showToast]
  );

  const renameCategory = useCallback(
    async (id, name) => {
      const updated = await apiRequest(`/api/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
      await Promise.all([
        apiRequest('/api/categories').then(setCategories),
        apiRequest('/api/products?includeHidden=true').then(setProducts),
      ]);
      showToast(`Category renamed to "${updated.name}".`, 'success');
      return updated;
    },
    [showToast]
  );

  const deleteCategory = useCallback(
    async (id) => {
      await apiRequest(`/api/categories/${id}`, { method: 'DELETE' });
      setCategories((prev) => prev.filter((c) => c._id !== id));
      showToast('Category deleted.', 'info');
    },
    [showToast]
  );

  // Order, Kitchen & Billing
  const updateOrderStatus = useCallback(
    async (id, orderStatus) => {
      const updated = await apiRequest(`/api/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus }),
      });
      orderMutationEpochRef.current += 1;
      const normalized = normalizeIncomingOrder(updated);
      setOrders((prev) => upsertSingleOrder(prev, normalized));
      apiRequest('/api/tables').then(setTables).catch(() => {});
      showToast(`Order ${normalized.orderCode} updated to ${normalized.orderStatus}.`, 'success');
      return normalized;
    },
    [showToast]
  );

  const markOrderPaid = useCallback(
    async (idOrCode) => {
      const updated = await apiRequest(`/api/billing/${encodeURIComponent(idOrCode)}/payment`, {
        method: 'PATCH',
      });
      orderMutationEpochRef.current += 1;
      const normalized = normalizeIncomingOrder(updated);
      setOrders((prev) => upsertSingleOrder(prev, normalized));
      apiRequest('/api/tables').then(setTables).catch(() => {});
      showToast(`Payment confirmed for ${normalized.orderCode} — now ACCEPTED.`, 'success');
      return normalized;
    },
    [showToast]
  );

  const setTableOccupancy = useCallback(
    async (tableNumber, occupancyStatus) => {
      await apiRequest(`/api/tables/${tableNumber}/occupancy`, {
        method: 'PATCH',
        body: JSON.stringify({ occupancyStatus }),
      });
      await apiRequest('/api/tables').then(setTables);
      showToast(`Table ${String(tableNumber).padStart(2, '0')} marked ${occupancyStatus}.`, 'info');
    },
    [showToast]
  );

  const saveSettings = useCallback(
    async (formDataOrObj) => {
      const isFormData = formDataOrObj instanceof FormData;
      const updated = await apiRequest('/api/settings', {
        method: 'PUT',
        body: isFormData ? formDataOrObj : JSON.stringify(formDataOrObj),
      });
      setSettings(updated);
      showToast('Restaurant settings saved.', 'success');
      return updated;
    },
    [showToast]
  );

  const value = useMemo(
    () => ({
      user,
      authChecking,
      loadingData,
      apiError,
      products,
      categories,
      orders,
      tables,
      settings,
      health,
      toasts,
      dismissToast,
      showToast,
      login,
      logout,
      refreshAllData,
      fetchHealth,
      createProduct,
      updateProduct,
      setProductAvailability,
      deleteProduct,
      createCategory,
      renameCategory,
      deleteCategory,
      updateOrderStatus,
      markOrderPaid,
      setTableOccupancy,
      saveSettings,
    }),
    [
      user,
      authChecking,
      loadingData,
      apiError,
      products,
      categories,
      orders,
      tables,
      settings,
      health,
      toasts,
      dismissToast,
      showToast,
      login,
      logout,
      refreshAllData,
      fetchHealth,
      createProduct,
      updateProduct,
      setProductAvailability,
      deleteProduct,
      createCategory,
      renameCategory,
      deleteCategory,
      updateOrderStatus,
      markOrderPaid,
      setTableOccupancy,
      saveSettings,
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
