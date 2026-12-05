import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_CATEGORIES } from '../data/demoCategories';
import { INITIAL_PRODUCTS } from '../data/demoProducts';
import { INITIAL_TABLES } from '../data/demoTables';
import { INITIAL_ORDERS } from '../data/demoOrders';
import { DEMO_ADMIN_CREDENTIALS, INITIAL_SETTINGS } from '../data/demoSettings';
import { STORAGE_KEYS, readStorage, writeStorage } from '../utils/storage';
import { generateOrderCode } from '../utils/orderCodeGenerator';

const RestaurantContext = createContext(null);

export function RestaurantProvider({ children }) {
  const [products, setProducts] = useState(() => readStorage(STORAGE_KEYS.PRODUCTS, INITIAL_PRODUCTS));
  const [categories, setCategories] = useState(() =>
    readStorage(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES)
  );
  const [orders, setOrders] = useState(() => readStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS));
  const [tables, setTables] = useState(() => readStorage(STORAGE_KEYS.TABLES, INITIAL_TABLES));
  const [settings, setSettings] = useState(() =>
    readStorage(STORAGE_KEYS.SETTINGS, INITIAL_SETTINGS)
  );
  const [cartsByTable, setCartsByTable] = useState(() => readStorage(STORAGE_KEYS.CARTS, {}));
  const [activeTable, setActiveTable] = useState(() =>
    readStorage(STORAGE_KEYS.ACTIVE_TABLE, null)
  );
  const [lastOrderId, setLastOrderId] = useState(() =>
    readStorage(STORAGE_KEYS.LAST_ORDER_ID, null)
  );
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() =>
    Boolean(readStorage(STORAGE_KEYS.ADMIN_SESSION, false))
  );
  const [toasts, setToasts] = useState([]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  // Persist changes to LocalStorage
  useEffect(() => {
    writeStorage(STORAGE_KEYS.PRODUCTS, products);
  }, [products]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.CATEGORIES, categories);
  }, [categories]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.ORDERS, orders);
  }, [orders]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.TABLES, tables);
  }, [tables]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.SETTINGS, settings);
  }, [settings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.CARTS, cartsByTable);
  }, [cartsByTable]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.ACTIVE_TABLE, activeTable);
  }, [activeTable]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.LAST_ORDER_ID, lastOrderId);
  }, [lastOrderId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.ADMIN_SESSION, isAdminAuthenticated);
  }, [isAdminAuthenticated]);

  // Cross-tab LocalStorage synchronization (frontend demo only)
  useEffect(() => {
    const handleStorage = (event) => {
      if (!event.key) return;
      try {
        const parsed = event.newValue ? JSON.parse(event.newValue) : null;
        switch (event.key) {
          case STORAGE_KEYS.PRODUCTS:
            if (Array.isArray(parsed)) setProducts(parsed);
            break;
          case STORAGE_KEYS.CATEGORIES:
            if (Array.isArray(parsed)) setCategories(parsed);
            break;
          case STORAGE_KEYS.ORDERS:
            if (Array.isArray(parsed)) setOrders(parsed);
            break;
          case STORAGE_KEYS.TABLES:
            if (Array.isArray(parsed)) setTables(parsed);
            break;
          case STORAGE_KEYS.SETTINGS:
            if (parsed && typeof parsed === 'object') setSettings(parsed);
            break;
          case STORAGE_KEYS.CARTS:
            if (parsed && typeof parsed === 'object') setCartsByTable(parsed);
            break;
          case STORAGE_KEYS.ADMIN_SESSION:
            setIsAdminAuthenticated(Boolean(parsed));
            break;
          default:
            break;
        }
      } catch (err) {
        console.warn('[StorageSync] Ignored malformed storage event:', err);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Lock active table from scanned QR query param
  const lockTableFromQr = useCallback((tableNum) => {
    const parsed = Number(tableNum);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 6) {
      return false;
    }
    setActiveTable(parsed);
    return true;
  }, []);

  // Resolve cart items dynamically against live products so price & availability changes take effect immediately before order placement
  const getCartForTable = useCallback(
    (tableNumber) => {
      const key = String(tableNumber || '');
      const rawItems = cartsByTable[key] || [];
      return rawItems
        .map((entry) => {
          const liveProduct = products.find((p) => p.id === entry.productId);
          if (!liveProduct) return null;
          const isUnavailable =
            liveProduct.stockStatus === 'Unavailable' || liveProduct.availability === false;
          return {
            productId: liveProduct.id,
            name: liveProduct.name,
            price: Number(liveProduct.price),
            image: liveProduct.image,
            category: liveProduct.category,
            isVeg: liveProduct.isVeg,
            stockStatus: liveProduct.stockStatus,
            isUnavailable,
            quantity: entry.quantity,
            subtotal: Number(liveProduct.price) * entry.quantity,
          };
        })
        .filter(Boolean);
    },
    [cartsByTable, products]
  );

  const addToCart = useCallback(
    (tableNumber, product) => {
      if (!tableNumber) return false;
      const liveProduct = products.find((p) => p.id === product.id) || product;
      if (liveProduct.stockStatus === 'Unavailable' || liveProduct.availability === false) {
        showToast(`${liveProduct.name} is currently unavailable.`, 'warning');
        return false;
      }

      const key = String(tableNumber);
      setCartsByTable((prev) => {
        const current = prev[key] || [];
        const existingIndex = current.findIndex((item) => item.productId === liveProduct.id);
        let updated;
        if (existingIndex >= 0) {
          updated = current.map((item, idx) =>
            idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
          );
        } else {
          updated = [...current, { productId: liveProduct.id, quantity: 1 }];
        }
        return { ...prev, [key]: updated };
      });

      showToast(`Added ${liveProduct.name} to Table ${String(tableNumber).padStart(2, '0')} cart.`, 'success');
      return true;
    },
    [products, showToast]
  );

  const updateCartQuantity = useCallback((tableNumber, productId, delta) => {
    if (!tableNumber) return;
    const key = String(tableNumber);
    setCartsByTable((prev) => {
      const current = prev[key] || [];
      const updated = current
        .map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0);
      return { ...prev, [key]: updated };
    });
  }, []);

  const removeFromCart = useCallback(
    (tableNumber, productId) => {
      if (!tableNumber) return;
      const key = String(tableNumber);
      const removedProd = products.find((p) => p.id === productId);
      setCartsByTable((prev) => {
        const current = prev[key] || [];
        return {
          ...prev,
          [key]: current.filter((item) => item.productId !== productId),
        };
      });
      if (removedProd) {
        showToast(`Removed ${removedProd.name} from cart.`, 'info');
      }
    },
    [products, showToast]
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

  // Place dine-in order (CASH or UPI only, always initializes paymentStatus = 'PENDING')
  const placeOrder = useCallback(
    ({ tableNumber, paymentMethod, customerNote = '' }) => {
      const resolvedTable = Number(tableNumber);
      if (!Number.isInteger(resolvedTable) || resolvedTable < 1 || resolvedTable > 6) {
        throw new Error('Invalid table number. Please re-scan your table QR code.');
      }
      if (paymentMethod !== 'CASH' && paymentMethod !== 'UPI') {
        throw new Error('Only Cash or UPI dine-in payments are accepted.');
      }

      const liveCart = getCartForTable(resolvedTable);
      if (liveCart.length === 0) {
        throw new Error('Your cart is empty.');
      }
      const blockedItem = liveCart.find((item) => item.isUnavailable);
      if (blockedItem) {
        throw new Error(`${blockedItem.name} became unavailable. Please remove it from your cart first.`);
      }

      const orderId = generateOrderCode(orders);
      const snapshotItems = liveCart.map((item) => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        category: item.category,
      }));
      const totalAmount = snapshotItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

      const newOrder = {
        id: orderId,
        tableNumber: resolvedTable,
        items: snapshotItems,
        totalAmount,
        paymentMethod,
        paymentStatus: 'PENDING',
        orderStatus: 'NEW',
        customerNote: customerNote.trim(),
        createdAt: new Date().toISOString(),
      };

      setOrders((prev) => [newOrder, ...prev]);
      setTables((prev) =>
        prev.map((table) =>
          table.tableNumber === resolvedTable
            ? { ...table, occupancyStatus: 'Has Active Order' }
            : table
        )
      );
      clearCart(resolvedTable);
      setLastOrderId(orderId);
      return newOrder;
    },
    [clearCart, getCartForTable, orders]
  );

  // Admin: Product CRUD
  const addProduct = useCallback(
    (payload) => {
      const stockStatus = payload.stockStatus || 'Available';
      const newProduct = {
        id: `prod-${Date.now().toString(36)}`,
        name: payload.name.trim(),
        description: payload.description.trim(),
        category: payload.category,
        price: Number(payload.price),
        image: payload.image,
        availability: stockStatus !== 'Unavailable',
        stockStatus,
        isVeg: Boolean(payload.isVeg),
      };
      setProducts((prev) => [newProduct, ...prev]);
      showToast(`Added "${newProduct.name}" to menu.`, 'success');
      return newProduct;
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (productId, updates) => {
      setProducts((prev) =>
        prev.map((prod) => {
          if (prod.id !== productId) return prod;
          const nextStock = updates.stockStatus ?? prod.stockStatus;
          return {
            ...prod,
            ...updates,
            price: updates.price !== undefined ? Number(updates.price) : prod.price,
            stockStatus: nextStock,
            availability: nextStock !== 'Unavailable',
          };
        })
      );
      showToast('Product updated across all platforms.', 'success');
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (productId) => {
      setProducts((prev) => prev.filter((prod) => prod.id !== productId));
      showToast('Product removed from menu.', 'info');
    },
    [showToast]
  );

  const setProductStockStatus = useCallback(
    (productId, stockStatus) => {
      setProducts((prev) =>
        prev.map((prod) =>
          prod.id === productId
            ? { ...prod, stockStatus, availability: stockStatus !== 'Unavailable' }
            : prod
        )
      );
      showToast(`Availability set to ${stockStatus}.`, 'success');
    },
    [showToast]
  );

  // Admin: Category CRUD
  const addCategory = useCallback(
    (name) => {
      const cleaned = name.trim();
      if (!cleaned) return false;
      if (categories.some((c) => c.toLowerCase() === cleaned.toLowerCase())) {
        showToast('Category already exists.', 'warning');
        return false;
      }
      setCategories((prev) => [...prev, cleaned]);
      showToast(`Category "${cleaned}" created.`, 'success');
      return true;
    },
    [categories, showToast]
  );

  const renameCategory = useCallback(
    (oldName, newName) => {
      const cleaned = newName.trim();
      if (!cleaned || cleaned === oldName) return false;
      if (categories.some((c) => c.toLowerCase() === cleaned.toLowerCase() && c !== oldName)) {
        showToast('Another category already uses this name.', 'warning');
        return false;
      }
      setCategories((prev) => prev.map((c) => (c === oldName ? cleaned : c)));
      setProducts((prev) =>
        prev.map((prod) => (prod.category === oldName ? { ...prod, category: cleaned } : prod))
      );
      showToast(`Renamed "${oldName}" to "${cleaned}".`, 'success');
      return true;
    },
    [categories, showToast]
  );

  const deleteCategory = useCallback(
    (categoryName) => {
      const hasProducts = products.some((p) => p.category === categoryName);
      if (hasProducts) {
        showToast('Move or delete products in this category first.', 'warning');
        return false;
      }
      setCategories((prev) => prev.filter((c) => c !== categoryName));
      showToast(`Deleted category "${categoryName}".`, 'info');
      return true;
    },
    [products, showToast]
  );

  // Order & Kitchen Status Updates
  const updateOrderStatus = useCallback(
    (orderId, nextStatus) => {
      setOrders((prev) =>
        prev.map((order) => (order.id === orderId ? { ...order, orderStatus: nextStatus } : order))
      );
      showToast(`Order ${orderId} marked as ${nextStatus}.`, 'success');
    },
    [showToast]
  );

  const markOrderPaid = useCallback(
    (orderId) => {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId
            ? { ...order, paymentStatus: 'PAID', paidAt: new Date().toISOString() }
            : order
        )
      );
      showToast(`Payment recorded for Order ${orderId}.`, 'success');
    },
    [showToast]
  );

  // Table Occupancy & Computed Table Summaries
  const tableSummaries = useMemo(() => {
    return tables.map((table) => {
      const tableOrders = orders.filter((o) => o.tableNumber === table.tableNumber);
      const activeOrders = tableOrders.filter(
        (o) =>
          o.orderStatus !== 'CANCELLED' &&
          (o.orderStatus !== 'SERVED' || o.paymentStatus === 'PENDING')
      );
      const totalActiveAmount = activeOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
      const pendingPaymentAmount = activeOrders
        .filter((o) => o.paymentStatus === 'PENDING')
        .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

      let effectiveStatus = table.occupancyStatus;
      if (activeOrders.length > 0) {
        effectiveStatus = 'Has Active Order';
      } else if (effectiveStatus === 'Has Active Order') {
        effectiveStatus = 'Available';
      }

      return {
        ...table,
        effectiveStatus,
        activeOrders,
        allOrders: tableOrders,
        totalActiveAmount,
        pendingPaymentAmount,
      };
    });
  }, [orders, tables]);

  const setTableOccupancy = useCallback(
    (tableNumber, occupancyStatus) => {
      setTables((prev) =>
        prev.map((t) => (t.tableNumber === tableNumber ? { ...t, occupancyStatus } : t))
      );
      showToast(`Table ${String(tableNumber).padStart(2, '0')} marked ${occupancyStatus}.`, 'info');
    },
    [showToast]
  );

  const updateSettings = useCallback(
    (updates) => {
      setSettings((prev) => ({ ...prev, ...updates }));
      showToast('Restaurant settings saved.', 'success');
    },
    [showToast]
  );

  // Demo Auth
  const loginAdmin = useCallback((adminId, password) => {
    if (
      adminId.trim() === DEMO_ADMIN_CREDENTIALS.adminId &&
      password === DEMO_ADMIN_CREDENTIALS.password
    ) {
      setIsAdminAuthenticated(true);
      return { success: true };
    }
    return { success: false, error: 'Invalid demo Admin ID or Password.' };
  }, []);

  const logoutAdmin = useCallback(() => {
    setIsAdminAuthenticated(false);
  }, []);

  const resetDemoData = useCallback(() => {
    setProducts(INITIAL_PRODUCTS);
    setCategories(INITIAL_CATEGORIES);
    setOrders(INITIAL_ORDERS);
    setTables(INITIAL_TABLES);
    setSettings(INITIAL_SETTINGS);
    setCartsByTable({});
    setLastOrderId(null);
    showToast('All demo data has been reset to factory defaults.', 'success');
  }, [showToast]);

  const value = useMemo(
    () => ({
      products,
      categories,
      orders,
      tables: tableSummaries,
      settings,
      activeTable,
      lastOrderId,
      isAdminAuthenticated,
      toasts,
      dismissToast,
      showToast,
      lockTableFromQr,
      getCartForTable,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      placeOrder,
      addProduct,
      updateProduct,
      deleteProduct,
      setProductStockStatus,
      addCategory,
      renameCategory,
      deleteCategory,
      updateOrderStatus,
      markOrderPaid,
      setTableOccupancy,
      updateSettings,
      loginAdmin,
      logoutAdmin,
      resetDemoData,
    }),
    [
      products,
      categories,
      orders,
      tableSummaries,
      settings,
      activeTable,
      lastOrderId,
      isAdminAuthenticated,
      toasts,
      dismissToast,
      showToast,
      lockTableFromQr,
      getCartForTable,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      placeOrder,
      addProduct,
      updateProduct,
      deleteProduct,
      setProductStockStatus,
      addCategory,
      renameCategory,
      deleteCategory,
      updateOrderStatus,
      markOrderPaid,
      setTableOccupancy,
      updateSettings,
      loginAdmin,
      logoutAdmin,
      resetDemoData,
    ]
  );

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}

export function useRestaurant() {
  const ctx = useContext(RestaurantContext);
  if (!ctx) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return ctx;
}
