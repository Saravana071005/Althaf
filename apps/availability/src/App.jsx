import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AvailabilityPage from './pages/AvailabilityPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AvailabilityPage />} />
        <Route path="/availability" element={<AvailabilityPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
