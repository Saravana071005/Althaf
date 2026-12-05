import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  X,
  ArrowRight,
  Utensils,
  RotateCcw,
  Users,
  Lock,
  AlertTriangle,
  Receipt,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import EmptyState from '../../components/common/EmptyState';
import CustomerLayout from '../../components/customer/CustomerLayout';
import ProductCard from '../../components/customer/ProductCard';
import StickyMiniCart from '../../components/customer/StickyMiniCart';
import { OrderStatusBadge } from '../../components/common/StatusBadges';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatTableLabel } from '../../utils/formatters';
import './CustomerPages.css';

export default function OrderPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTable = searchParams.get('table');
  const parsedTable = Number(rawTable);
  const isValidTable = Number.isInteger(parsedTable) && parsedTable >= 1 && parsedTable <= 6;

  useDocumentTitle(isValidTable ? `${formatTableLabel(parsedTable)} Dine-In` : 'Invalid Table QR');

  const {
    products,
    categories,
    orders,
    tables,
    settings,
    lockTableFromQr,
    getCartForTable,
    addToCart,
    updateCartQuantity,
  } = useRestaurant();

  const initialView = searchParams.get('view') === 'menu' ? 'menu' : 'welcome';
  const [viewMode, setViewMode] = useState(initialView);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('all'); // 'all' | 'available' | 'unavailable'

  useEffect(() => {
    if (isValidTable) {
      lockTableFromQr(parsedTable);
    }
  }, [isValidTable, parsedTable, lockTableFromQr]);

  useEffect(() => {
    if (searchParams.get('view') === 'menu') {
      setViewMode('menu');
    } else {
      setViewMode('welcome');
    }
  }, [rawTable, searchParams]);

  const tableInfo = useMemo(
    () => tables.find((t) => t.tableNumber === parsedTable),
    [tables, parsedTable]
  );

  const cartItems = useMemo(
    () => (isValidTable ? getCartForTable(parsedTable) : []),
    [isValidTable, parsedTable, getCartForTable]
  );

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartTotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.subtotal, 0),
    [cartItems]
  );

  const tableActiveOrders = useMemo(() => {
    if (!isValidTable) return [];
    return orders.filter(
      (o) =>
        o.tableNumber === parsedTable &&
        o.orderStatus !== 'CANCELLED' &&
        (o.orderStatus !== 'SERVED' || o.paymentStatus === 'PENDING')
    );
  }, [isValidTable, orders, parsedTable]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' || product.category === selectedCategory;

      const isUnavailable =
        product.stockStatus === 'Unavailable' || product.availability === false;
      const matchesAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && !isUnavailable) ||
        (availabilityFilter === 'unavailable' && isUnavailable);

      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);

      return matchesCategory && matchesAvailability && matchesSearch;
    });
  }, [products, searchQuery, selectedCategory, availabilityFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'All' || availabilityFilter !== 'all';

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setAvailabilityFilter('all');
  };

  const handleExploreMenu = () => {
    setViewMode('menu');
    setSearchParams({ table: String(parsedTable), view: 'menu' }, { replace: true });
  };

  if (!isValidTable) {
    return (
      <CustomerLayout tableNumber={null} showCartLink={false}>
        <div className="container" style={{ padding: '3rem 1rem' }}>
          <EmptyState
            icon={AlertTriangle}
            title="Invalid or Missing Table QR Code"
            description="Please scan one of the six official table QR codes (Table 01 through Table 06) at Altaf Food Court to start your dine-in order."
            action={
              <Link to="/" className="btn btn-primary">
                Choose a Demo Table QR
              </Link>
            }
          />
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

            <div className="welcome-card__table-chip">
              <Lock size={15} />
              {formatTableLabel(parsedTable)} • Locked via QR
            </div>

            <h1 className="welcome-card__title">Welcome to Altaf Food Court</h1>

            <p className="welcome-card__message">
              We are delighted to host you at {formatTableLabel(parsedTable)}. Browse our
              freshly prepared rice bowls, wok specials, charcoal grills, and cool
              beverages — order effortlessly right from your table.
            </p>

            <div className="welcome-card__meta">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Users size={15} /> Capacity: {tableInfo?.capacity || 4} Guests
              </span>
              <span>•</span>
              <span>Dine-In Service Only</span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '0.35rem' }}
              onClick={handleExploreMenu}
            >
              <Utensils size={18} />
              Explore Our Menu
              <ArrowRight size={18} />
            </button>

            {cartCount > 0 ? (
              <Link to="/cart" className="btn btn-outline" style={{ width: '100%' }}>
                Resume Cart ({cartCount} {cartCount === 1 ? 'item' : 'items'} •{' '}
                {formatCurrency(cartTotal)})
              </Link>
            ) : null}

            {tableActiveOrders.length > 0 ? (
              <div
                style={{
                  width: '100%',
                  marginTop: '0.5rem',
                  padding: '0.85rem 1rem',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--color-ivory)',
                  border: '1px solid var(--color-border)',
                  textAlign: 'left',
                }}
              >
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: 'var(--color-burgundy-dark)',
                    marginBottom: '0.45rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Receipt size={14} />
                  Active Orders at {formatTableLabel(parsedTable)}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {tableActiveOrders.map((ord) => (
                    <Link
                      key={ord.id}
                      to={`/order-success?orderId=${encodeURIComponent(ord.id)}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '0.84rem',
                        padding: '0.35rem 0.5rem',
                        borderRadius: 8,
                        background: '#fff',
                        border: '1px solid var(--color-border)',
                      }}
                    >
                      <span>
                        <strong>{ord.id}</strong> • {formatCurrency(ord.totalAmount)}
                      </span>
                      <OrderStatusBadge status={ord.orderStatus} />
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout tableNumber={parsedTable} cartCount={cartCount}>
      <div className="container menu-page-container">
        <div className="page-back-bar">
          <div className="page-title-block">
            <h1>Dine-In Menu</h1>
            <p>
              Ordering for <strong>{formatTableLabel(parsedTable)}</strong> •{' '}
              {settings.openingHours}
            </p>
          </div>

          {tableActiveOrders.length > 0 ? (
            <Link
              to={`/order-success?orderId=${encodeURIComponent(tableActiveOrders[0].id)}`}
              className="btn btn-secondary btn-sm"
            >
              <Receipt size={15} />
              Track {tableActiveOrders[0].id}
            </Link>
          ) : null}
        </div>

        <section className="card menu-controls-card" aria-label="Search and filter menu">
          <div className="menu-search-row">
            <div className="search-input-wrap">
              <Search size={17} className="search-input-wrap__icon" />
              <input
                type="search"
                className="input-field search-input-wrap__input"
                placeholder="Search Chicken Fried Rice, Biryani, Lime Juice..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search menu items"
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

            {hasActiveFilters ? (
              <button type="button" className="btn btn-outline btn-sm" onClick={clearAllFilters}>
                <RotateCcw size={14} />
                Clear Filters
              </button>
            ) : null}
          </div>

          <div className="filter-pills-scroll" role="tablist" aria-label="Menu categories">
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
                className={`filter-pill ${availabilityFilter === 'all' ? 'filter-pill--active' : ''}`}
                onClick={() => setAvailabilityFilter('all')}
              >
                All Items ({products.length})
              </button>
              <button
                type="button"
                className={`filter-pill ${
                  availabilityFilter === 'available' ? 'filter-pill--active' : ''
                }`}
                onClick={() => setAvailabilityFilter('available')}
              >
                Available Only (
                {
                  products.filter(
                    (p) => p.stockStatus !== 'Unavailable' && p.availability !== false
                  ).length
                }
                )
              </button>
              <button
                type="button"
                className={`filter-pill ${
                  availabilityFilter === 'unavailable' ? 'filter-pill--active' : ''
                }`}
                onClick={() => setAvailabilityFilter('unavailable')}
              >
                Unavailable (
                {
                  products.filter(
                    (p) => p.stockStatus === 'Unavailable' || p.availability === false
                  ).length
                }
                )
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
            title="No matching dishes found"
            description="Try clearing your search query or switching to another menu category."
            action={
              <button type="button" className="btn btn-primary" onClick={clearAllFilters}>
                Show All Menu Items
              </button>
            }
          />
        ) : (
          <div className="menu-grid">
            {filteredProducts.map((product) => {
              const cartEntry = cartItems.find((c) => c.productId === product.id);
              return (
                <ProductCard
                  key={product.id}
                  product={product}
                  quantityInCart={cartEntry ? cartEntry.quantity : 0}
                  onAdd={() => addToCart(parsedTable, product)}
                  onIncrement={() => updateCartQuantity(parsedTable, product.id, 1)}
                  onDecrement={() => updateCartQuantity(parsedTable, product.id, -1)}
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
