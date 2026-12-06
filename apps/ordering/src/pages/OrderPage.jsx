import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X, RotateCcw, AlertTriangle, RefreshCw } from 'lucide-react';
import { AVAILABILITY } from '../../../../shared/constants/availability.js';
import CustomerLayout from '../components/CustomerLayout';
import PreparingMenuLoader from '../components/PreparingMenuLoader';
import ProductCard from '../components/ProductCard';
import StickyMiniCart from '../components/StickyMiniCart';
import { useOrdering } from '../context/OrderingContext';

const MIN_PREP_DISPLAY_MS = 1150;

export default function OrderPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const {
    products,
    categories,
    settings,
    loading,
    apiError,
    activeTable,
    loadSharedMenuData,
    lockTableFromQr,
    getCartForTable,
    addToCart,
    updateCartQuantity,
    showToast,
  } = useOrdering();

  const rawTableParam = searchParams.get('table');
  const skipWelcome = Boolean(location.state?.skipWelcome);
  const [resolvedTable, setResolvedTable] = useState(activeTable);
  const [minDelayElapsed, setMinDelayElapsed] = useState(skipWelcome);
  const lastScanKeyRef = useRef('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');

  useEffect(() => {
    const result = lockTableFromQr(rawTableParam);
    setResolvedTable(result.table);

    if (result.tamperedAttempt) {
      showToast('Active dine-in session preserved.', 'info');
      navigate('/order', { replace: true, state: { skipWelcome: true } });
    }
  }, [rawTableParam, lockTableFromQr, navigate, showToast]);

  useEffect(() => {
    if (!resolvedTable) return undefined;
    if (skipWelcome) {
      setMinDelayElapsed(true);
      return undefined;
    }

    const scanKey = `${resolvedTable}:${rawTableParam || 'resume'}`;
    if (lastScanKeyRef.current !== scanKey) {
      lastScanKeyRef.current = scanKey;
      setMinDelayElapsed(false);
    }

    const timer = window.setTimeout(() => {
      setMinDelayElapsed(true);
    }, MIN_PREP_DISPLAY_MS);

    return () => window.clearTimeout(timer);
  }, [resolvedTable, rawTableParam, skipWelcome]);

  const cartItems = useMemo(
    () => (resolvedTable ? getCartForTable(resolvedTable) : []),
    [resolvedTable, getCartForTable]
  );

  const cartCount = cartItems.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cartItems.reduce((s, i) => s + i.subtotal, 0);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const catId = p.categoryId?._id || p.categoryId;
      const catName = p.categoryId?.name || '';
      const matchCat = selectedCategory === 'ALL' || catId === selectedCategory;
      const isUnavailable = p.availability === AVAILABILITY.UNAVAILABLE;
      const matchAvail =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && !isUnavailable) ||
        (availabilityFilter === 'unavailable' && isUnavailable);
      const matchSearch =
        !q ||
        p.productName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q);
      return matchCat && matchAvail && matchSearch;
    });
  }, [products, searchQuery, selectedCategory, availabilityFilter]);

  if (!resolvedTable) {
    return (
      <CustomerLayout hasValidSession={false} showCartLink={false}>
        <div className="container" style={{ padding: '3rem 1rem' }}>
          <div className="empty-state">
            <div className="empty-state__icon"><AlertTriangle size={26} /></div>
            <h2 className="empty-state__title">Table QR Scan Required</h2>
            <p className="empty-state__desc">
              Please scan the QR code placed on your dining table at Altaf Food Court to view our live menu.
            </p>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  // Wait for both minimum ~1s animation display AND real backend API loading completion
  if (!minDelayElapsed || loading) {
    return (
      <CustomerLayout hasValidSession={false} showCartLink={false}>
        <PreparingMenuLoader
          heading="Welcome to ALTAF FOOD COURT"
          message="Preparing Your Menu..."
        />
      </CustomerLayout>
    );
  }

  if (apiError && products.length === 0) {
    return (
      <CustomerLayout hasValidSession={true} cartCount={cartCount}>
        <div className="container" style={{ padding: '3rem 1rem' }}>
          <div className="empty-state">
            <div className="empty-state__icon"><AlertTriangle size={26} /></div>
            <h2 className="empty-state__title">Unable to Load Menu</h2>
            <p className="empty-state__desc">{apiError}</p>
            <button type="button" className="btn btn-primary" onClick={loadSharedMenuData}>
              <RefreshCw size={16} /> Retry Loading Menu
            </button>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  const hasFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'ALL' || availabilityFilter !== 'all';

  return (
    <CustomerLayout hasValidSession={true} cartCount={cartCount}>
      <div className="container" style={{ paddingTop: '1.2rem', paddingBottom: '6.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.75rem', color: 'var(--color-burgundy-dark)' }}>
              Dine-In Menu
            </h1>
            <p style={{ margin: '0.15rem 0 0', color: 'var(--color-muted)', fontSize: '0.88rem' }}>
              {settings?.restaurantName || 'ALTAF FOOD COURT'} • {settings?.openingHours || 'Open Daily'}
            </p>
          </div>
        </div>

        {apiError ? (
          <div className="card" style={{ padding: '0.9rem 1rem', marginBottom: '1rem', background: '#fee2e2', color: '#b91c1c', fontWeight: 600 }}>
            {apiError}
          </div>
        ) : null}

        <section className="card" style={{ padding: '1rem 1.15rem', marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem', alignItems: 'center' }}>
            <div className="search-input-wrap">
              <Search size={17} className="search-input-wrap__icon" />
              <input
                type="search"
                className="input-field search-input-wrap__input"
                placeholder="Search Biryani, Fried Rice, Noodles, Lime Juice..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery ? (
                <button type="button" className="search-input-wrap__clear" onClick={() => setSearchQuery('')}>
                  <X size={16} />
                </button>
              ) : null}
            </div>
            {hasFilters ? (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('ALL');
                  setAvailabilityFilter('all');
                }}
              >
                <RotateCcw size={14} /> Clear Filters
              </button>
            ) : null}
          </div>

          <div className="filter-pills-scroll">
            <button
              type="button"
              className={`filter-pill ${selectedCategory === 'ALL' ? 'filter-pill--active' : ''}`}
              onClick={() => setSelectedCategory('ALL')}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                className={`filter-pill ${selectedCategory === cat._id ? 'filter-pill--active' : ''}`}
                onClick={() => setSelectedCategory(cat._id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="availability-filter-row">
            <div className="availability-pills">
              <button
                type="button"
                className={`filter-pill ${availabilityFilter === 'all' ? 'filter-pill--active' : ''}`}
                onClick={() => setAvailabilityFilter('all')}
              >
                All ({products.length})
              </button>
              <button
                type="button"
                className={`filter-pill ${availabilityFilter === 'available' ? 'filter-pill--active' : ''}`}
                onClick={() => setAvailabilityFilter('available')}
              >
                Available Only
              </button>
              <button
                type="button"
                className={`filter-pill ${availabilityFilter === 'unavailable' ? 'filter-pill--active' : ''}`}
                onClick={() => setAvailabilityFilter('unavailable')}
              >
                Unavailable
              </button>
            </div>
            <span style={{ fontSize: '0.84rem', color: 'var(--color-muted)', fontWeight: 600 }}>
              Showing {filteredProducts.length} dish(es)
            </span>
          </div>
        </section>

        {filteredProducts.length === 0 ? (
          <div className="empty-state">
            <h3 className="empty-state__title">No dishes available matching your filter</h3>
            <p className="empty-state__desc">Clear your search or try another category.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('ALL');
                setAvailabilityFilter('all');
              }}
            >
              Show All Dishes
            </button>
          </div>
        ) : (
          <div className="menu-grid">
            {filteredProducts.map((product) => {
              const entry = cartItems.find((c) => c.productMongoId === product._id);
              return (
                <ProductCard
                  key={product._id}
                  product={product}
                  quantityInCart={entry ? entry.quantity : 0}
                  onAdd={() => addToCart(resolvedTable, product)}
                  onIncrement={() => updateCartQuantity(resolvedTable, product._id, 1)}
                  onDecrement={() => updateCartQuantity(resolvedTable, product._id, -1)}
                />
              );
            })}
          </div>
        )}
      </div>

      <StickyMiniCart itemCount={cartCount} totalAmount={cartTotal} to="/cart" />
    </CustomerLayout>
  );
}
