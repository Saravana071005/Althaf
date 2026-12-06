import React, { useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  SlidersHorizontal,
  UtensilsCrossed,
  Tags,
  ToggleRight,
  IndianRupee,
  Image as ImageIcon,
  ClipboardList,
  ChefHat,
  Armchair,
  QrCode,
  ReceiptIndianRupee,
  History,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { normalizeOrderStatus, ORDER_STATUS } from '../../../../shared/constants/orderStatus.js';
import BrandLogo from './BrandLogo';
import { AVAILABILITY_APP_URL, resolveOrderingBaseUrl } from '../api/client';
import { useAdmin } from '../context/AdminContext';
import './AdminLayout.css';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Home / Dashboard', icon: LayoutDashboard },
  { to: '/menu', label: 'Menu Management', icon: SlidersHorizontal },
  { to: '/products', label: 'Products', icon: UtensilsCrossed },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/food-availability', label: 'Food Availability', icon: ToggleRight },
  { to: '/prices', label: 'Price Management', icon: IndianRupee },
  { to: '/images', label: 'Image Management', icon: ImageIcon },
  { to: '/orders', label: 'Live Orders', icon: ClipboardList },
  { to: '/kitchen', label: 'Chef Dashboard', icon: ChefHat },
  { to: '/tables', label: 'Table Management', icon: Armchair },
  { to: '/qr-codes', label: 'QR Code Management', icon: QrCode },
  { to: '/billing', label: 'Billing', icon: ReceiptIndianRupee },
  { to: '/history', label: 'Order History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, authChecking, orders, settings, health, apiError, refreshAllData, logout } = useAdmin();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const orderingUrlResolution = resolveOrderingBaseUrl(settings);

  const pendingPaymentCount = useMemo(
    () =>
      orders.filter(
        (o) => normalizeOrderStatus(o.orderStatus, o.paymentStatus) === ORDER_STATUS.PENDING
      ).length,
    [orders]
  );

  const acceptedKitchenCount = useMemo(
    () =>
      orders.filter(
        (o) => normalizeOrderStatus(o.orderStatus, o.paymentStatus) === ORDER_STATUS.ACCEPTED
      ).length,
    [orders]
  );

  const activeLiveOrdersCount = pendingPaymentCount + acceptedKitchenCount;

  if (authChecking) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div className="card" style={{ padding: '1.5rem 2rem' }}>
          Verifying Admin Session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));
  const pageTitle = currentNav ? currentNav.label : 'Owner Admin Control Center';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="admin-shell">
      {sidebarOpen ? (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      ) : null}

      <aside className={`admin-sidebar no-print ${sidebarOpen ? 'admin-sidebar--open' : ''}`}>
        <div className="admin-sidebar__header">
          <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
            <BrandLogo variant="light" size="sm" subtitle="Master Control Center" />
          </Link>
          <button
            type="button"
            className="modal-close-btn admin-mobile-toggle"
            style={{ color: '#f5ebd9' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-sidebar__nav" aria-label="Admin Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badge =
              item.to === '/orders'
                ? activeLiveOrdersCount
                : item.to === '/kitchen'
                  ? acceptedKitchenCount
                  : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `admin-nav-link ${isActive ? 'admin-nav-link--active' : ''}`
                }
              >
                <span className="admin-nav-link__left">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {badge > 0 ? <span className="admin-nav-pill">{badge}</span> : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar__footer">
          {orderingUrlResolution.isValid ? (
            <a
              href={orderingUrlResolution.baseOrderUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm admin-sidebar__footer-btn"
            >
              <ExternalLink size={14} />
              Customer Ordering Site
            </a>
          ) : (
            <button
              type="button"
              disabled
              title={orderingUrlResolution.errorMessage}
              className="btn btn-sm admin-sidebar__footer-btn"
            >
              <ExternalLink size={14} />
              Ordering URL Not Set
            </button>
          )}
          {AVAILABILITY_APP_URL ? (
            <a
              href={AVAILABILITY_APP_URL}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sm admin-sidebar__footer-btn"
            >
              <ExternalLink size={14} />
              Public Availability Site
            </a>
          ) : null}
          <button
            type="button"
            className="btn btn-sm admin-sidebar__footer-btn"
            onClick={handleLogout}
          >
            <LogOut size={14} />
            Logout ({user.adminId})
          </button>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar no-print">
          <div className="admin-topbar__left">
            <button
              type="button"
              className="btn btn-outline btn-sm admin-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <h1 className="admin-topbar__title">{pageTitle}</h1>
          </div>

          <div className="admin-topbar__right">
            {acceptedKitchenCount > 0 ? (
              <Link to="/kitchen" className="badge badge-gold" style={{ padding: '0.36rem 0.78rem' }}>
                <Bell size={13} />
                {acceptedKitchenCount} Accepted to Serve
              </Link>
            ) : pendingPaymentCount > 0 ? (
              <Link to="/orders" className="badge badge-limited" style={{ padding: '0.36rem 0.78rem' }}>
                <Bell size={13} />
                {pendingPaymentCount} Pending Payment
              </Link>
            ) : null}

            <span className={`badge ${health?.dbConnected ? 'badge-available' : 'badge-unavailable'}`}>
              {health?.dbConnected ? 'MongoDB Connected' : 'DB Disconnected'}
            </span>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={refreshAllData}
              title="Refresh from backend API"
            >
              <RefreshCw size={14} />
              Sync
            </button>
          </div>
        </header>

        <main className="admin-content">
          {apiError ? (
            <div
              className="card"
              style={{
                padding: '0.9rem 1.1rem',
                marginBottom: '1rem',
                background: 'var(--status-unavailable-bg)',
                borderColor: 'var(--status-unavailable-border)',
                color: 'var(--status-unavailable-text)',
                fontWeight: 600,
              }}
            >
              {apiError}
            </div>
          ) : null}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
