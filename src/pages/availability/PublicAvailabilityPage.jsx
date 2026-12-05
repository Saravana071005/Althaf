import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
  Info,
  Store,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import EmptyState from '../../components/common/EmptyState';
import { AvailabilityBadge, DietIndicator } from '../../components/common/StatusBadges';
import { DEMO_LOCALITIES } from '../../data/demoSettings';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency } from '../../utils/formatters';
import './PublicAvailabilityPage.css';

export default function PublicAvailabilityPage() {
  useDocumentTitle("Check Today's Food Availability");
  const { products, categories, settings } = useRestaurant();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'available' | 'limited' | 'unavailable'
  const [selectedLocality, setSelectedLocality] = useState(null);
  const [showLocalityPicker, setShowLocalityPicker] = useState(false);

  const counts = useMemo(() => {
    const available = products.filter((p) => p.stockStatus === 'Available').length;
    const limited = products.filter((p) => p.stockStatus === 'Limited Stock').length;
    const unavailable = products.filter(
      (p) => p.stockStatus === 'Unavailable' || p.availability === false
    ).length;
    return { available, limited, unavailable };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchCat = selectedCategory === 'All' || product.category === selectedCategory;
      const isUnavailable =
        product.stockStatus === 'Unavailable' || product.availability === false;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'available' && !isUnavailable) ||
        (statusFilter === 'limited' && product.stockStatus === 'Limited Stock') ||
        (statusFilter === 'unavailable' && isUnavailable);
      const matchSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q);
      return matchCat && matchStatus && matchSearch;
    });
  }, [products, searchQuery, selectedCategory, statusFilter]);

  const hasFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'All' || statusFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setStatusFilter('all');
  };

  const handleCheckMyDistance = () => {
    setShowLocalityPicker(true);
    if (!selectedLocality) {
      setSelectedLocality(DEMO_LOCALITIES[1]);
    }
  };

  const withinRadius =
    selectedLocality && selectedLocality.distanceKm <= Number(settings.serviceRadiusKm || 2);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-ivory)' }}>
      <header className="customer-header">
        <div className="container customer-header__inner">
          <Link to="/" aria-label="Back to Altaf Food Court Home">
            <BrandLogo size="sm" />
          </Link>
          <div className="customer-header__right">
            <span className="badge badge-gold hide-on-mobile">
              <Store size={12} /> Public Availability View
            </span>
            <Link to="/" className="btn btn-outline btn-sm">
              Ecosystem Hub
            </Link>
          </div>
        </div>
      </header>

      <section className="availability-hero">
        <div className="container availability-hero__grid">
          <div>
            <span className="landing-eyebrow">
              Live Kitchen Stock Status • Dine-In Preview Only
            </span>
            <h1 className="availability-hero__title">
              Check Today&apos;s Food Availability
            </h1>
            <p style={{ margin: 0, color: 'rgba(245, 235, 217, 0.88)', maxWidth: '56ch' }}>
              Check which freshly prepared dishes are currently available at{' '}
              <strong>{settings.restaurantName}</strong> before you visit. No pre-ordering,
              delivery, or takeaway is offered online.
            </p>

            <div className="availability-hero__meta">
              <span>
                <MapPin size={15} color="#d4af37" />
                {settings.address}
              </span>
              <span>
                <Clock size={15} color="#d4af37" />
                {settings.openingHours}
              </span>
              <span>
                <Phone size={15} color="#d4af37" />
                {settings.phone}
              </span>
            </div>

            <div className="availability-stats-row">
              <div className="avail-stat-pill">
                <strong>{counts.available}</strong>
                <span>Available Now</span>
              </div>
              <div className="avail-stat-pill">
                <strong>{counts.limited}</strong>
                <span>Limited Stock</span>
              </div>
              <div className="avail-stat-pill">
                <strong>{counts.unavailable}</strong>
                <span>Unavailable</span>
              </div>
            </div>
          </div>

          <aside className="location-demo-card" aria-label="Service radius check">
            <div className="location-demo-card__head">
              <h2 className="location-demo-card__title">
                <MapPin size={18} color="#6e1423" />
                2 KM Service Radius Checker
              </h2>
              <span className="badge badge-gold">Demo Mode</span>
            </div>

            <div style={{ fontSize: '0.84rem', color: 'var(--color-charcoal-soft)' }}>
              <strong>Restaurant Location:</strong> {settings.address}
            </div>

            <div className="radius-meter">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700 }}>
                <span>Dine-In Reach Indicator</span>
                <span style={{ color: 'var(--color-burgundy)' }}>
                  {settings.serviceRadiusKm} KM Radius
                </span>
              </div>
              <div className="radius-meter__bar">
                <div
                  className="radius-meter__fill"
                  style={{
                    width: selectedLocality
                      ? `${Math.min(100, Math.round((selectedLocality.distanceKm / 4) * 100))}%`
                      : '50%',
                    backgroundColor: !selectedLocality
                      ? '#c69749'
                      : withinRadius
                        ? '#15803d'
                        : '#b91c1c',
                  }}
                />
              </div>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ width: '100%' }}
              onClick={handleCheckMyDistance}
            >
              <Navigation size={15} />
              Check My Distance (Demo Location)
            </button>

            {showLocalityPicker ? (
              <div style={{ marginTop: '0.85rem' }}>
                <label htmlFor="demo-locality-select" className="form-label" style={{ fontSize: '0.78rem' }}>
                  Select a Nearby Demo Locality (No GPS Permission Needed):
                </label>
                <select
                  id="demo-locality-select"
                  className="select-field"
                  style={{ padding: '0.48rem 0.7rem', fontSize: '0.86rem' }}
                  value={selectedLocality?.id || ''}
                  onChange={(e) => {
                    const found = DEMO_LOCALITIES.find((l) => l.id === e.target.value);
                    setSelectedLocality(found || null);
                  }}
                >
                  {DEMO_LOCALITIES.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} — {loc.distanceKm} km ({loc.area})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {selectedLocality ? (
              <div
                style={{
                  marginTop: '0.75rem',
                  padding: '0.68rem 0.85rem',
                  borderRadius: 'var(--radius-sm)',
                  background: withinRadius ? 'var(--status-available-bg)' : 'var(--status-unavailable-bg)',
                  color: withinRadius ? 'var(--status-available-text)' : 'var(--status-unavailable-text)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                {withinRadius ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
                <span>
                  {selectedLocality.name}: {selectedLocality.distanceKm} km away —{' '}
                  {withinRadius
                    ? `Within ${settings.serviceRadiusKm} KM service area!`
                    : `Outside ${settings.serviceRadiusKm} KM service radius.`}
                </span>
              </div>
            ) : null}

            <p style={{ margin: '0.7rem 0 0', fontSize: '0.75rem', color: 'var(--color-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Info size={13} style={{ flexShrink: 0 }} />
              Demo location placeholder — live GPS &amp; map routing arrive in Phase 2.
            </p>
          </aside>
        </div>
      </section>

      <main className="container availability-main">
        <div
          className="card"
          style={{
            padding: '0.85rem 1.05rem',
            marginBottom: '1.15rem',
            background: 'var(--color-gold-soft)',
            borderColor: 'rgba(198, 151, 73, 0.45)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
            fontSize: '0.86rem',
            color: '#543809',
          }}
        >
          <span>
            <strong>Live Availability Board:</strong> Updates from the Admin Kitchen Portal reflect
            immediately below. Visit the restaurant and scan your table QR to dine in.
          </span>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            <span className="badge badge-available">Available</span>
            <span className="badge badge-limited">Limited Stock</span>
            <span className="badge badge-unavailable">Unavailable</span>
          </div>
        </div>

        <section className="card menu-controls-card" aria-label="Search and filter food availability">
          <div className="menu-search-row">
            <div className="search-input-wrap">
              <Search size={17} className="search-input-wrap__icon" />
              <input
                type="search"
                className="input-field search-input-wrap__input"
                placeholder="Search Food (e.g. Chicken 65, Fried Rice, Lime Juice...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search food availability"
              />
              {searchQuery ? (
                <button
                  type="button"
                  className="search-input-wrap__clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>

            {hasFilters ? (
              <button type="button" className="btn btn-outline btn-sm" onClick={clearFilters}>
                <RotateCcw size={14} />
                Clear Filters
              </button>
            ) : null}
          </div>

          <div className="filter-pills-scroll" role="tablist" aria-label="Category filter">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`filter-pill ${selectedCategory === cat ? 'filter-pill--active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="availability-filter-row">
            <div className="availability-pills">
              <button
                type="button"
                className={`filter-pill ${statusFilter === 'all' ? 'filter-pill--active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                All Dishes ({products.length})
              </button>
              <button
                type="button"
                className={`filter-pill ${statusFilter === 'available' ? 'filter-pill--active' : ''}`}
                onClick={() => setStatusFilter('available')}
              >
                Available Only ({counts.available + counts.limited})
              </button>
              <button
                type="button"
                className={`filter-pill ${statusFilter === 'limited' ? 'filter-pill--active' : ''}`}
                onClick={() => setStatusFilter('limited')}
              >
                Limited Stock ({counts.limited})
              </button>
              <button
                type="button"
                className={`filter-pill ${statusFilter === 'unavailable' ? 'filter-pill--active' : ''}`}
                onClick={() => setStatusFilter('unavailable')}
              >
                Unavailable ({counts.unavailable})
              </button>
            </div>

            <span style={{ fontSize: '0.84rem', color: 'var(--color-muted)', fontWeight: 600 }}>
              Showing {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'dish' : 'dishes'}
            </span>
          </div>
        </section>

        {filteredProducts.length === 0 ? (
          <EmptyState
            icon={Search}
            title="No matching dishes"
            description="Try clearing your search or selecting another food category."
            action={
              <button type="button" className="btn btn-primary" onClick={clearFilters}>
                Clear Filters
              </button>
            }
          />
        ) : (
          <div className="avail-showcase-grid">
            {filteredProducts.map((product) => {
              const isUnavailable =
                product.stockStatus === 'Unavailable' || product.availability === false;
              return (
                <article
                  key={product.id}
                  className={`card avail-dish-card ${
                    isUnavailable ? 'avail-dish-card--unavailable' : ''
                  }`}
                >
                  <div className="avail-dish-card__media">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="avail-dish-card__img"
                    />
                    <div className="avail-dish-card__top-badges">
                      <DietIndicator isVeg={product.isVeg} />
                      <AvailabilityBadge
                        stockStatus={product.stockStatus}
                        availability={product.availability}
                      />
                    </div>
                  </div>

                  <div className="avail-dish-card__body">
                    <div className="menu-card__category">{product.category}</div>
                    <h3 className="menu-card__title">{product.name}</h3>
                    <p className="menu-card__desc">{product.description}</p>

                    <div className="avail-dish-card__footer">
                      <span className="menu-card__price">{formatCurrency(product.price)}</span>
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          color: isUnavailable
                            ? 'var(--status-unavailable-text)'
                            : product.stockStatus === 'Limited Stock'
                              ? 'var(--status-limited-text)'
                              : 'var(--status-available-text)',
                        }}
                      >
                        {isUnavailable
                          ? 'Out of Stock Today'
                          : product.stockStatus === 'Limited Stock'
                            ? 'Few Portions Left'
                            : 'Served Dine-In'}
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
