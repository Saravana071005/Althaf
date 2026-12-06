import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X, ArrowRight, Utensils, RotateCcw, Users, Lock, AlertTriangle } from 'lucide-react';
import { AVAILABILITY } from '../../../../shared/constants/availability.js';
import { TABLE_CAPACITY, TABLE_COUNT } from '../../../../shared/constants/tables.js';
import { formatCurrency, formatTableLabel } from '../../../../shared/utils/formatters.js';
import BrandLogo from '../components/BrandLogo';
import CustomerLayout from '../components/CustomerLayout';
import ProductCard from '../components/ProductCard';
import StickyMiniCart from '../components/StickyMiniCart';
import { useOrdering } from '../context/OrderingContext';

export default function OrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTable = searchParams.get('table');
  const parsedTable = Number(rawTable);
  const isValidTable = Number.isInteger(parsedTable) && parsedTable >= 1 && parsedTable <= TABLE_COUNT;

  const {
    products,
    categories,
    settings,
    loading,
    apiError,
    lockTableFromQr,
    getCartForTable,
    addToCart,
    updateCartQuantity,
  } = useOrdering();

  const initialView = searchParams.get('view') === 'menu' ? 'menu' : 'welcome';
  const [viewMode, setViewMode] = useState(initialView);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [availabilityFilter, setAvailabilityFilter] = useState('all');

  useEffect(() => {
    if (isValidTable) lockTableFromQr(parsedTable);
  }, [isValidTable, parsedTable, lockTableFromQr]);

  useEffect(() => {
    setViewMode(searchParams.get('view') === 'menu' ? 'menu' : 'welcome');
  }, [rawTable, searchParams]);

  const cartItems = useMemo(
    () => (isValidTable ? getCartForTable(parsedTable) : []),
    [isValidTable, parsedTable, getCartForTable]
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

  if (!isValidTable) {
    return (
      <CustomerLayout tableNumber={null} showCartLink={false}>
        <div className="container" style={{ padding: '3rem 1rem' }}>
          <div className="empty-state">
            <div className="empty-state__icon"><AlertTriangle size={26} /></div>
            <h2 className="empty-state__title">Invalid or Missing Table QR Code</h2>
            <p className="empty-state__desc">Please scan a valid table QR (Table 01 to Table 06) to begin dine-in ordering.</p>
            <Link to="/" className="btn btn-primary">Select a Table QR</Link>
          </div>
        </div>
      </CustomerLayout>
    );
  }

  if (viewMode === 'welcome') {
    return (
      <CustomerLayout tableNumber={parsedTable} cartCount={cartCount}>
        <section className="welcome-screen">
          <div className="welcome-card">
            <BrandLogo size="lg" />
            <div className="table-lock-pill" style={{ padding: '0.5rem 1.15rem', fontSize: '0.92rem' }}>
              <Lock size={15} /> {formatTableLabel(parsedTable)} • Automatically Detected
            </div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.65rem, 4vw, 2.15rem)', color: 'var(--color-burgundy-dark)' }}>
              Welcome to Altaf Food Court
            </h1>
            <p style={{ margin: 0, color: 'var(--color-charcoal-soft)', maxWidth: '40ch' }}>
              Browse freshly updated dishes from our kitchen for {formatTableLabel(parsedTable)} and place your dine-in order seamlessly.
            </p>
            <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.82rem', color: 'var(--color-muted)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Users size={14} /> Capacity: {TABLE_CAPACITY} Members
              </span>
              <span>•</span>
              <span>Dine-In Only</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%' }}
              onClick={() => {
                setViewMode('menu');
                setSearchParams({ table: String(parsedTable), view: 'menu' }, { replace: true });
              }}
            >
              <Utensils size={18} /> Explore Our Menu <ArrowRight size={18} />
            </button>
            {cartCount > 0 ? (
              <Link to="/cart" className="btn btn-outline" style={{ width: '100%' }}>
                Resume Cart ({cartCount} items • {formatCurrency(cartTotal)})
              </Link>
            ) : null}
          </div>
        </section>
      </CustomerLayout>
    );
  }

  const hasFilters = searchQuery.trim() !== '' || selectedCategory !== 'ALL' || availabilityFilter !== 'all';

  return (
    <CustomerLayout tableNumber={parsedTable} cartCount={cartCount}>
      <div className="container" style={{ paddingTop: '1.2rem', paddingBottom: '6.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.75rem', color: 'var(--color-burgundy-dark)' }}>
              Dine-In Menu
            </h1>
            <p style={{ margin: '0.15rem 0 0', color: 'var(--color-muted)', fontSize: '0.88rem' }}>
              {formatTableLabel(parsedTable)} • {settings?.openingHours || 'Open Daily'}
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
                onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setAvailabilityFilter('all'); }}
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
              <button type="button" className={`filter-pill ${availabilityFilter === 'all' ? 'filter-pill--active' : ''}`} onClick={() => setAvailabilityFilter('all')}>
                All ({products.length})
              </button>
              <button type="button" className={`filter-pill ${availabilityFilter === 'available' ? 'filter-pill--active' : ''}`} onClick={() => setAvailabilityFilter('available')}>
                Available Only
              </button>
              <button type="button" className={`filter-pill ${availabilityFilter === 'unavailable' ? 'filter-pill--active' : ''}`} onClick={() => setAvailabilityFilter('unavailable')}>
                Unavailable
              </button>
            </div>
            <span style={{ fontSize: '0.84rem', color: 'var(--color-muted)', fontWeight: 600 }}>
              {loading ? 'Loading menu...' : `Showing ${filteredProducts.length} dish(es)`}
            </span>
          </div>
        </section>

        {filteredProducts.length === 0 && !loading ? (
          <div className="empty-state">
            <h3 className="empty-state__title">No dishes match your filter</h3>
            <p className="empty-state__desc">Clear your search or try another category.</p>
            <button type="button" className="btn btn-primary" onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); setAvailabilityFilter('all'); }}>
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
                  onAdd={() => addToCart(parsedTable, product)}
                  onIncrement={() => updateCartQuantity(parsedTable, product._id, 1)}
                  onDecrement={() => updateCartQuantity(parsedTable, product._id, -1)}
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
