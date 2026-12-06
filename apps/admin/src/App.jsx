import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from './components/AdminLayout';
import ToastContainer from './components/ToastContainer';
import { AdminProvider, useAdmin } from './context/AdminContext';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import MenuManagementPage from './pages/MenuManagementPage';
import CategoriesPage from './pages/CategoriesPage';
import FoodAvailabilityPage from './pages/FoodAvailabilityPage';
import PriceManagementPage from './pages/PriceManagementPage';
import ImageManagementPage from './pages/ImageManagementPage';
import LiveOrdersPage from './pages/LiveOrdersPage';
import KitchenDashboardPage from './pages/KitchenDashboardPage';
import TableManagementPage from './pages/TableManagementPage';
import QrCodesPage from './pages/QrCodesPage';
import BillingPage from './pages/BillingPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import SettingsPage from './pages/SettingsPage';

function AdminRoutesShell() {
  const { toasts, dismissToast } = useAdmin();

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<AdminLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route
            path="menu"
            element={
              <MenuManagementPage headingNote="Master Control Center: Create, edit, toggle availability (AVAILABLE / LIMITED / UNAVAILABLE), manage visibility, prices, and Cloudinary images — changes sync immediately to Customer Ordering and Public Availability." />
            }
          />
          <Route path="products" element={<MenuManagementPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="food-availability" element={<FoodAvailabilityPage />} />
          <Route path="prices" element={<PriceManagementPage />} />
          <Route path="images" element={<ImageManagementPage />} />
          <Route path="orders" element={<LiveOrdersPage />} />
          <Route path="kitchen" element={<KitchenDashboardPage />} />
          <Route path="tables" element={<TableManagementPage />} />
          <Route path="qr-codes" element={<QrCodesPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="history" element={<OrderHistoryPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
      </Routes>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <AdminProvider>
      <BrowserRouter>
        <AdminRoutesShell />
      </BrowserRouter>
    </AdminProvider>
  );
}
