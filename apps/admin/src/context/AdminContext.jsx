import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  apiRequest,
  createRealtimeSocket,
  getAuthToken,
  setAuthToken,
} from '../api/client';

const AdminContext = createContext(null);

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
      setOrders(ords);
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

  // Fetch data + subscribe to Socket.IO once authenticated
  useEffect(() => {
    if (!user) return undefined;
    refreshAllData();

    const socket = createRealtimeSocket();
    const reloadProducts = () =>
      apiRequest('/api/products?includeHidden=true').then(setProducts).catch(() => {});
    const reloadCategories = () =>
      apiRequest('/api/categories').then(setCategories).catch(() => {});
    const reloadOrdersAndTables = () => {
      apiRequest('/api/orders').then(setOrders).catch(() => {});
      apiRequest('/api/tables').then(setTables).catch(() => {});
    };

    socket.on('menu:updated', reloadProducts);
    socket.on('categories:updated', reloadCategories);
    socket.on('order:created', () => {
      reloadOrdersAndTables();
      showToast('New dine-in order received from customer QR!', 'info');
    });
    socket.on('order:updated', reloadOrdersAndTables);
    socket.on('table:updated', () =>
      apiRequest('/api/tables').then(setTables).catch(() => {})
    );
    socket.on('settings:updated', () =>
      apiRequest('/api/settings').then(setSettings).catch(() => {})
    );

    // Fallback HTTP polling for serverless deployments without persistent Socket.IO
    const pollTimer = window.setInterval(() => {
      reloadProducts();
      reloadOrdersAndTables();
    }, 15000);

    return () => {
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
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      apiRequest('/api/tables').then(setTables).catch(() => {});
      showToast(`Order ${updated.orderCode} marked ${orderStatus}.`, 'success');
      return updated;
    },
    [showToast]
  );

  const markOrderPaid = useCallback(
    async (idOrCode) => {
      const updated = await apiRequest(`/api/billing/${encodeURIComponent(idOrCode)}/payment`, {
        method: 'PATCH',
      });
      setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      apiRequest('/api/tables').then(setTables).catch(() => {});
      showToast(`Payment verified for ${updated.orderCode}.`, 'success');
      return updated;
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
