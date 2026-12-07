import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AVAILABILITY } from '../../../../shared/constants/availability.js';
import { createRealtimeSocket, fetchAvailabilityPayload } from '../api/client';
import FoodFooter from '../components/FoodFooter';
import FoodNavbar from '../components/FoodNavbar';
import HeroSection from '../components/HeroSection';
import ProductAvailability from '../components/ProductAvailability';

export default function AvailabilityPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [restaurant, setRestaurant] = useState(null);
  const [summary, setSummary] = useState({ available: 0, limited: 0, unavailable: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedLocality, setSelectedLocality] = useState(null);
  const [showLocalityPicker, setShowLocalityPicker] = useState(false);
  const [availabilityRevealed, setAvailabilityRevealed] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const handleHeroProgress = useCallback((progress) => {
    setAvailabilityRevealed((prev) => {
      if (progress >= 0.88 && !prev) return true;
      if (progress < 0.82 && prev) return false;
      return prev;
    });
  }, []);

  const loadLiveAvailability = useCallback(async () => {
    try {
      setApiError('');
      const data = await fetchAvailabilityPayload();
      setProducts(data.products || []);
      setCategories(data.categories || []);
      setSummary(data.summary || { available: 0, limited: 0, unavailable: 0, total: 0 });
      setRestaurant(data.restaurant || null);
      setLastSyncedAt(new Date());
    } catch (err) {
      setApiError(err.message || 'Unable to connect to shared restaurant backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLiveAvailability();

    // Real-time Socket.IO updates from Admin Menu Management
    const socket = createRealtimeSocket();
    socket.on('menu:updated', loadLiveAvailability);
    socket.on('categories:updated', loadLiveAvailability);
    socket.on('settings:updated', loadLiveAvailability);

    // Periodic 30s fallback poll
    const interval = window.setInterval(loadLiveAvailability, 30000);

    return () => {
      socket.disconnect();
      window.clearInterval(interval);
    };
  }, [loadLiveAvailability]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catId = p.categoryId?._id || p.categoryId;
      const catName = p.categoryId?.name || '';
      const matchCat = selectedCategory === 'ALL' || catId === selectedCategory;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'available' && p.availability !== AVAILABILITY.UNAVAILABLE) ||
        (statusFilter === 'limited' && p.availability === AVAILABILITY.LIMITED) ||
        (statusFilter === 'unavailable' && p.availability === AVAILABILITY.UNAVAILABLE);
      const matchSearch =
        !q ||
        p.productName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q);
      return matchCat && matchStatus && matchSearch;
    });
  }, [products, searchQuery, selectedCategory, statusFilter]);

  return (
    <div className="avail-page-shell">
      <FoodNavbar onRefresh={loadLiveAvailability} loading={loading} />

      <HeroSection restaurant={restaurant} onProgressChange={handleHeroProgress} />

      <ProductAvailability
        revealed={availabilityRevealed}
        loading={loading}
        apiError={apiError}
        restaurant={restaurant}
        summary={summary}
        products={products}
        categories={categories}
        filteredProducts={filteredProducts}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        selectedLocality={selectedLocality}
        setSelectedLocality={setSelectedLocality}
        showLocalityPicker={showLocalityPicker}
        setShowLocalityPicker={setShowLocalityPicker}
        lastSyncedAt={lastSyncedAt}
      />

      <FoodFooter restaurant={restaurant} onRefresh={loadLiveAvailability} />
    </div>
  );
}
