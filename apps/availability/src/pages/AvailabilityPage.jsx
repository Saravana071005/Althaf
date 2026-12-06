import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Clock,
  Phone,
  Search,
  X,
  RotateCcw,
  Navigation,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  XCircle,
  Info,
  Store,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react';
import { AVAILABILITY } from '../../../../shared/constants/availability.js';
import { BRAND, DEMO_LOCALITIES } from '../../../../shared/constants/brand.js';
import { formatCurrency, resolveImageUrl } from '../../../../shared/utils/formatters.js';
import { API_BASE_URL, createRealtimeSocket, fetchAvailabilityPayload } from '../api/client';
import HeroSection from '../components/HeroSection';

function AvailabilityBadge({ availability }) {
  if (availability === AVAILABILITY.UNAVAILABLE) {
    return <span className="badge badge-unavailable"><XCircle size={12} /> Unavailable</span>;
  }
  if (availability === AVAILABILITY.LIMITED) {
    return <span className="badge badge-limited"><AlertTriangle size={12} /> Limited Stock</span>;
  }
  return <span className="badge badge-available"><CheckCircle2 size={12} /> Available</span>;
}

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
      if (progress >= 0.9 && !prev) return true;
      if (progress < 0.84 && prev) return false;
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

  const radiusKm = Number(restaurant?.serviceRadiusKm || BRAND.defaultRadiusKm);
  const withinRadius = selectedLocality && selectedLocality.distanceKm <= radiusKm;
  const hasFilters = searchQuery.trim() !== '' || selectedCategory !== 'ALL' || statusFilter !== 'all';

  return (
    <div className="avail-page-shell">
      <header className="avail-header">
        <div className="container avail-header__inner">
          <div className="brand-logo brand-logo--sm">
            <span className="brand-logo__crest" aria-hidden="true">
              <UtensilsCrossed className="brand-logo__icon" />
            </span>
            <span className="brand-logo__text">
              <span className="brand-logo__top">ALTAF</span>
              <span className="brand-logo__bottom">FOOD COURT</span>
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="badge badge-gold hide-on-mobile">
              <Store size={12} /> Live Public Availability
            </span>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadLiveAvailability}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        </div>
      </header>

      <HeroSection restaurant={restaurant} onProgressChange={handleHeroProgress} />

      <main
        id="availability-section"
        className={`container avail-main-section ${
          availabilityRevealed ? 'avail-main-section--revealed' : 'avail-main-section--waiting'
        }`}
      >
        <section className="avail-overview-section">
          <div className="availability-overview__grid">
            <div className="card availability-overview__card">
              <div>
                <span className="badge badge-gold">
                  Synced Live from Kitchen • Discovery Only
                </span>
                <h2 className="availability-overview__title">Check Today&apos;s Food Availability</h2>
                <p style={{ margin: 0, color: 'var(--color-muted)', maxWidth: '54ch', fontSize: '0.94rem' }}>
                  Verify which dishes are currently available at{' '}
                  <strong style={{ color: 'var(--color-burgundy-dark)' }}>
                    {restaurant?.restaurantName || BRAND.name}
                  </strong>{' '}
                  before visiting for dine-in. No online ordering, delivery, or takeaway is offered here.
                </p>

                <div className="availability-hero__meta">
                  <span><MapPin size={15} color="#d4af37" /> {restaurant?.address || BRAND.defaultAddress}</span>
                  <span><Clock size={15} color="#d4af37" /> {restaurant?.openingHours || BRAND.defaultHours}</span>
                  <span><Phone size={15} color="#d4af37" /> {restaurant?.phone || BRAND.defaultPhone}</span>
                </div>
              </div>

              <div className="availability-stats-row">
                <div className="avail-stat-pill">
                  <strong>{summary.available}</strong>
                  <span>Available Now</span>
                </div>
                <div className="avail-stat-pill">
                  <strong>{summary.limited}</strong>
                  <span>Limited Stock</span>
                </div>
                <div className="avail-stat-pill">
                  <strong>{summary.unavailable}</strong>
                  <span>Unavailable</span>
                </div>
              </div>
            </div>

            <aside className="location-demo-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem', color: 'var(--color-burgundy-dark)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={18} color="#d4af37" /> {radiusKm} KM Service Radius
                </h2>
                <span className="badge badge-gold">Info UI</span>
              </div>

              <div style={{ fontSize: '0.84rem', color: 'var(--color-charcoal-soft)' }}>
                <strong>Location:</strong> {restaurant?.address || BRAND.defaultAddress}
              </div>

              <div className="radius-meter">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
                  <span>Dine-In Reach</span>
                  <span style={{ color: 'var(--color-burgundy)' }}>{radiusKm} KM Radius</span>
                </div>
                <div className="radius-meter__bar">
                  <div
                    className="radius-meter__fill"
                    style={{
                      width: selectedLocality ? `${Math.min(100, Math.round((selectedLocality.distanceKm / 4) * 100))}%` : '50%',
                      backgroundColor: !selectedLocality ? '#c69749' : withinRadius ? '#15803d' : '#b91c1c',
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ width: '100%' }}
                onClick={() => {
                  setShowLocalityPicker(true);
                  if (!selectedLocality) setSelectedLocality(DEMO_LOCALITIES[1]);
                }}
              >
                <Navigation size={15} /> Check My Distance
              </button>

              {showLocalityPicker ? (
                <div style={{ marginTop: '0.8rem' }}>
                  <label htmlFor="loc-select" className="form-label" style={{ fontSize: '0.78rem' }}>
                    Select Nearby Area:
                  </label>
                  <select
                    id="loc-select"
                    className="select-field"
                    style={{ padding: '0.45rem 0.65rem', fontSize: '0.86rem' }}
                    value={selectedLocality?.id || ''}
                    onChange={(e) => setSelectedLocality(DEMO_LOCALITIES.find((l) => l.id === e.target.value) || null)}
                  >
                    {DEMO_LOCALITIES.map((loc) => (
                      <option key={loc.id} value={loc.id}>{loc.name} — {loc.distanceKm} km</option>
                    ))}
                  </select>
                </div>
              ) : null}

              {selectedLocality ? (
                <div
                  style={{
                    marginTop: '0.75rem',
                    padding: '0.65rem 0.8rem',
                    borderRadius: 'var(--radius-sm)',
                    background: withinRadius ? 'var(--status-available-bg)' : 'var(--status-unavailable-bg)',
                    color: withinRadius ? 'var(--status-available-text)' : 'var(--status-unavailable-text)',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  {withinRadius ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
                  <span>
                    {selectedLocality.name} ({selectedLocality.distanceKm} km) —{' '}
                    {withinRadius ? `Within ${radiusKm} KM area!` : `Outside ${radiusKm} KM radius.`}
                  </span>
                </div>
              ) : null}

              <p style={{ margin: '0.7rem 0 0', fontSize: '0.75rem', color: 'var(--color-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Info size={13} /> Reference distance checker without automatic GPS prompts.
              </p>
            </aside>
          </div>
        </section>

        {apiError ? (
          <div className="card" style={{ padding: '0.9rem 1rem', marginBottom: '1rem', background: 'var(--status-unavailable-bg)', borderColor: 'var(--status-unavailable-border)', color: 'var(--status-unavailable-text)', fontWeight: 600 }}>
            Shared Backend Connection Notice: {apiError}
          </div>
        ) : null}

        <div className="card" style={{ padding: '0.85rem 1.05rem', marginBottom: '1.15rem', background: 'rgba(110, 20, 35, 0.22)', borderColor: 'rgba(212, 175, 55, 0.4)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem', fontSize: '0.85rem', color: '#f3cf83' }}>
          <span>
            <strong>Live Stock Feed:</strong> Connected to shared restaurant menu API
            {lastSyncedAt ? ` (Updated ${lastSyncedAt.toLocaleTimeString()})` : ''}.
          </span>
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            <span className="badge badge-available">AVAILABLE</span>
            <span className="badge badge-limited">LIMITED</span>
            <span className="badge badge-unavailable">UNAVAILABLE</span>
          </div>
        </div>

        <section className="card" style={{ padding: '1rem 1.15rem', marginBottom: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.7rem', alignItems: 'center' }}>
            <div className="search-input-wrap">
              <Search size={17} className="search-input-wrap__icon" />
              <input
                type="search"
                className="input-field search-input-wrap__input"
                placeholder="Search Food (e.g. Biryani, Chicken 65, Fresh Lime Juice...)"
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
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setStatusFilter('all'); }}>
                <RotateCcw size={14} /> Clear Filters
              </button>
            ) : null}
          </div>

          <div className="filter-pills-scroll">
            <button type="button" className={`filter-pill ${selectedCategory === 'ALL' ? 'filter-pill--active' : ''}`} onClick={() => setSelectedCategory('ALL')}>All</button>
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
              <button type="button" className={`filter-pill ${statusFilter === 'all' ? 'filter-pill--active' : ''}`} onClick={() => setStatusFilter('all')}>All Dishes ({products.length})</button>
              <button type="button" className={`filter-pill ${statusFilter === 'available' ? 'filter-pill--active' : ''}`} onClick={() => setStatusFilter('available')}>Available Only</button>
              <button type="button" className={`filter-pill ${statusFilter === 'limited' ? 'filter-pill--active' : ''}`} onClick={() => setStatusFilter('limited')}>Limited Stock</button>
              <button type="button" className={`filter-pill ${statusFilter === 'unavailable' ? 'filter-pill--active' : ''}`} onClick={() => setStatusFilter('unavailable')}>Unavailable</button>
            </div>
            <span style={{ fontSize: '0.84rem', color: 'var(--color-muted)', fontWeight: 600 }}>
              {loading ? 'Loading availability...' : `Showing ${filteredProducts.length} dish(es)`}
            </span>
          </div>
        </section>

        {filteredProducts.length === 0 && !loading ? (
          <div className="empty-state">
            <h3 className="empty-state__title">No matching dishes</h3>
            <p className="empty-state__desc">Clear your search or select another food category.</p>
            <button type="button" className="btn btn-primary" onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setStatusFilter('all'); }}>
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="avail-showcase-grid">
            {filteredProducts.map((p) => {
              const isUnavailable = p.availability === AVAILABILITY.UNAVAILABLE;
              return (
                <article key={p._id} className={`card avail-dish-card ${isUnavailable ? 'avail-dish-card--unavailable' : ''}`}>
                  <div className="avail-dish-card__media">
                    <img
                      src={resolveImageUrl(p.imageUrl, API_BASE_URL)}
                      alt={p.productName}
                      loading="lazy"
                      className="avail-dish-card__img"
                    />
                    <div className="avail-dish-card__top-badges">
                      <span className={`diet-dot ${p.isVeg ? 'diet-dot--veg' : 'diet-dot--nonveg'}`} />
                      <AvailabilityBadge availability={p.availability} />
                    </div>
                  </div>
                  <div className="avail-dish-card__body">
                    <div style={{ fontSize: '0.73rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--color-gold)', marginBottom: 3 }}>
                      {p.categoryId?.name || 'Menu'}
                    </div>
                    <h3 style={{ margin: '0 0 0.3rem', fontFamily: 'var(--font-display)', fontSize: '1.12rem', color: 'var(--color-burgundy-dark)' }}>
                      {p.productName}
                    </h3>
                    <p style={{ margin: '0 0 0.85rem', fontSize: '0.84rem', color: 'var(--color-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', flex: 1 }}>
                      {p.description}
                    </p>
                    <div className="avail-dish-card__footer">
                      <strong style={{ fontSize: '1.08rem' }}>{formatCurrency(p.price)}</strong>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: isUnavailable ? 'var(--status-unavailable-text)' : p.availability === AVAILABILITY.LIMITED ? 'var(--status-limited-text)' : 'var(--status-available-text)' }}>
                        {isUnavailable ? 'Out of Stock' : p.availability === AVAILABILITY.LIMITED ? 'Few Portions Left' : 'Served Dine-In'}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
