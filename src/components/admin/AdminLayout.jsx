import React, { useMemo, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  Tags,
  ClipboardList,
  ChefHat,
  Armchair,
  QrCode,
  ReceiptIndianRupee,
  Settings,
  LogOut,
  RotateCcw,
  Menu,
  X,
  ExternalLink,
  Bell,
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import ConfirmDialog from '../common/ConfirmDialog';
import { useRestaurant } from '../../context/RestaurantContext';
import './AdminLayout.css';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/products', label: 'Products', icon: UtensilsCrossed },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/orders', label: 'Live Orders', icon: ClipboardList },
  { to: '/admin/kitchen', label: 'Kitchen Dashboard', icon: ChefHat },
  { to: '/admin/tables', label: 'Table Management', icon: Armchair },
  { to: '/admin/qr-codes', label: 'QR Code Management', icon: QrCode },
  { to: '/admin/billing', label: 'Billing', icon: ReceiptIndianRupee },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { isAdminAuthenticated, orders, logoutAdmin, resetDemoData } = useRestaurant();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const newOrdersCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'NEW').length,
    [orders]
  );

  const activeKitchenCount = useMemo(
    () =>
      orders.filter(
        (o) => o.orderStatus !== 'SERVED' && o.orderStatus !== 'CANCELLED'
      ).length,
    [orders]
  );

  if (!isAdminAuthenticated) {
    return <Navigate to="/admin" state={{ from: location.pathname }} replace />;
  }

  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));
  const pageTitle = currentNav ? currentNav.label : 'Owner & Kitchen Portal';

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin');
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
          <Link to="/admin/dashboard" onClick={() => setSidebarOpen(false)}>
            <BrandLogo variant="light" size="sm" subtitle="Admin & Kitchen" />
          </Link>
          <button
            type="button"
            className="modal-close-btn admin-mobile-toggle"
            style={{ color: '#f5ebd9' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-sidebar__nav" aria-label="Admin navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badgeCount =
              item.to === '/admin/orders'
                ? newOrdersCount
                : item.to === '/admin/kitchen'
                  ? activeKitchenCount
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
                  <Icon size={18} />
                  <span>{item.label}</span>
                </span>
                {badgeCount > 0 ? <span className="admin-nav-pill">{badgeCount}</span> : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar__footer">
          <Link
            to="/"
            className="btn btn-sm admin-sidebar__footer-btn"
            onClick={() => setSidebarOpen(false)}
          >
            <ExternalLink size={15} />
            Customer QR Hub
          </Link>
          <Link
            to="/availability"
            className="btn btn-sm admin-sidebar__footer-btn"
            onClick={() => setSidebarOpen(false)}
          >
            <ExternalLink size={15} />
            Public Availability
          </Link>
          <button
            type="button"
            className="btn btn-sm admin-sidebar__footer-btn"
            onClick={() => setResetConfirmOpen(true)}
          >
            <RotateCcw size={15} />
            Reset Demo Data
          </button>
          <button
            type="button"
            className="btn btn-sm admin-sidebar__footer-btn"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            Logout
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
              aria-label="Open navigation menu"
            >
              <Menu size={18} />
            </button>
            <h1 className="admin-topbar__title">{pageTitle}</h1>
          </div>

          <div className="admin-topbar__right">
            {newOrdersCount > 0 ? (
              <Link to="/admin/kitchen" className="badge badge-limited" style={{ padding: '0.38rem 0.8rem' }}>
                <Bell size={13} />
                {newOrdersCount} New {newOrdersCount === 1 ? 'Order' : 'Orders'}
              </Link>
            ) : null}
            <span className="badge badge-gold">Frontend Demo • LocalStorage</span>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demo Data?"
        message="This will restore the default 28 menu items, 8 categories, 6 tables, sample kitchen orders, and restaurant settings in this browser."
        confirmLabel="Reset Demo Data"
        variant="danger"
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
