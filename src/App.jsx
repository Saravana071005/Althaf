import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { Compass } from 'lucide-react';
import ToastContainer from './components/common/ToastContainer';
import EmptyState from './components/common/EmptyState';
import AdminLayout from './components/admin/AdminLayout';
import { RestaurantProvider, useRestaurant } from './context/RestaurantContext';

// Platform 1: Customer QR Dine-In
import LandingPage from './pages/customer/LandingPage';
import OrderPage from './pages/customer/OrderPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import OrderSuccessPage from './pages/customer/OrderSuccessPage';

// Platform 2: Owner Admin & Chef Kitchen
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import KitchenDashboardPage from './pages/kitchen/KitchenDashboardPage';
import AdminTablesPage from './pages/admin/AdminTablesPage';
import AdminQrCodesPage from './pages/admin/AdminQrCodesPage';
import AdminBillingPage from './pages/admin/AdminBillingPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

// Platform 3: Public Food Availability
import PublicAvailabilityPage from './pages/availability/PublicAvailabilityPage';

function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '4rem 1rem' }}>
      <EmptyState
        icon={Compass}
        title="Page Not Found"
        description="The requested route does not exist in Altaf Food Court."
        action={
          <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/" className="btn btn-primary">
              Customer QR Hub
            </Link>
            <Link to="/availability" className="btn btn-outline">
              Public Availability
            </Link>
            <Link to="/admin" className="btn btn-outline">
              Admin Portal
            </Link>
          </div>
        }
      />
    </div>
  );
}

function AppShell() {
  const { toasts, dismissToast } = useRestaurant();

  return (
    <>
      <Routes>
        {/* Platform 1: Customer QR Ordering */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/order" element={<OrderPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/order-success" element={<OrderSuccessPage />} />

        {/* Platform 2: Owner Admin & Chef Kitchen */}
        <Route path="/admin" element={<AdminLoginPage />} />
        <Route path="/admin/*" element={<AdminLayout />}>
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="kitchen" element={<KitchenDashboardPage />} />
          <Route path="tables" element={<AdminTablesPage />} />
          <Route path="qr-codes" element={<AdminQrCodesPage />} />
          <Route path="billing" element={<AdminBillingPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>

        {/* Platform 3: Public Food Availability */}
        <Route path="/availability" element={<PublicAvailabilityPage />} />

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <RestaurantProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </RestaurantProvider>
  );
}
