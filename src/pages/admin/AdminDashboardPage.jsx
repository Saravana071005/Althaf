import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  ClipboardList,
  Clock,
  IndianRupee,
  ChefHat,
  ArrowRight,
} from 'lucide-react';
import { OrderStatusBadge, PaymentStatusBadge } from '../../components/common/StatusBadges';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency, formatRelativeTime, formatTableLabel } from '../../utils/formatters';

export default function AdminDashboardPage() {
  useDocumentTitle('Owner Dashboard');
  const { products, categories, orders, tables } = useRestaurant();

  const stats = useMemo(() => {
    const totalProducts = products.length;
    const availableProducts = products.filter(
      (p) => p.stockStatus !== 'Unavailable' && p.availability !== false
    ).length;
    const limitedStockCount = products.filter((p) => p.stockStatus === 'Limited Stock').length;
    const unavailableProducts = products.filter(
      (p) => p.stockStatus === 'Unavailable' || p.availability === false
    ).length;

    const nonCancelledOrders = orders.filter((o) => o.orderStatus !== 'CANCELLED');
    const pendingOrders = nonCancelledOrders.filter(
      (o) => o.orderStatus !== 'SERVED'
    ).length;

    const paidRevenue = nonCancelledOrders
      .filter((o) => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
    const pendingRevenue = nonCancelledOrders
      .filter((o) => o.paymentStatus === 'PENDING')
      .reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    return {
      totalProducts,
      availableProducts,
      limitedStockCount,
      unavailableProducts,
      todaysOrders: orders.length,
      pendingOrders,
      totalDemoRevenue: paidRevenue + pendingRevenue,
      paidRevenue,
      pendingRevenue,
    };
  }, [products, orders]);

  const categoryChartData = useMemo(() => {
    const counts = categories.map((cat) => {
      const catProducts = products.filter((p) => p.category === cat);
      const avail = catProducts.filter(
        (p) => p.stockStatus !== 'Unavailable' && p.availability !== false
      ).length;
      return {
        category: cat,
        total: catProducts.length,
        available: avail,
        unavailable: catProducts.length - avail,
      };
    });
    const maxTotal = Math.max(1, ...counts.map((c) => c.total));
    return { counts, maxTotal };
  }, [categories, products]);

  const statusBreakdown = useMemo(() => {
    const statuses = ['NEW', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED', 'CANCELLED'];
    return statuses.map((st) => ({
      status: st,
      count: orders.filter((o) => o.orderStatus === st).length,
    }));
  }, [orders]);

  const activeTablesCount = tables.filter((t) => t.effectiveStatus !== 'Available').length;

  return (
    <div>
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Total Products</span>
            <span className="kpi-card__icon">
              <UtensilsCrossed size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats.totalProducts}</div>
          <div className="kpi-card__sub">Across {categories.length} menu categories</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Available Products</span>
            <span className="kpi-card__icon" style={{ background: '#dcfce7', color: '#15803d' }}>
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats.availableProducts}</div>
          <div className="kpi-card__sub">Includes {stats.limitedStockCount} Limited Stock</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Unavailable Products</span>
            <span className="kpi-card__icon" style={{ background: '#fee2e2', color: '#b91c1c' }}>
              <XCircle size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats.unavailableProducts}</div>
          <div className="kpi-card__sub">Hidden from customer add-to-cart</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Today&apos;s Orders</span>
            <span className="kpi-card__icon">
              <ClipboardList size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats.todaysOrders}</div>
          <div className="kpi-card__sub">{activeTablesCount} of 6 tables active</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Pending Orders</span>
            <span className="kpi-card__icon" style={{ background: '#ffedd5', color: '#c2410c' }}>
              <Clock size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{stats.pendingOrders}</div>
          <div className="kpi-card__sub">Active in kitchen pipeline</div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-card__label">Today&apos;s Demo Revenue</span>
            <span className="kpi-card__icon" style={{ background: '#f7eedc', color: '#8a621c' }}>
              <IndianRupee size={18} />
            </span>
          </div>
          <div className="kpi-card__value">{formatCurrency(stats.totalDemoRevenue)}</div>
          <div className="kpi-card__sub">
            Paid: {formatCurrency(stats.paidRevenue)} • Pending: {formatCurrency(stats.pendingRevenue)}
          </div>
        </div>
      </div>

      <div className="dashboard-charts-grid">
        <section className="card chart-panel">
          <h2>Menu Availability by Category</h2>
          <p className="chart-panel__sub">
            Live local demo inventory across all restaurant categories
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.68rem' }}>
            {categoryChartData.counts.map((row) => {
              const availPct = Math.round((row.available / categoryChartData.maxTotal) * 100);
              const unavailPct = Math.round((row.unavailable / categoryChartData.maxTotal) * 100);
              return (
                <div key={row.category}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      marginBottom: '0.22rem',
                    }}
                  >
                    <span>{row.category}</span>
                    <span style={{ color: 'var(--color-muted)' }}>
                      {row.available} avail / {row.total} total
                    </span>
                  </div>
                  <div
                    style={{
                      height: 11,
                      borderRadius: 99,
                      background: 'var(--color-ivory)',
                      overflow: 'hidden',
                      display: 'flex',
                      border: '1px solid var(--color-border)',
                    }}
                  >
                    <div
                      style={{
                        width: `${availPct}%`,
                        background: 'var(--color-burgundy)',
                        transition: 'width 240ms ease',
                      }}
                    />
                    <div
                      style={{
                        width: `${unavailPct}%`,
                        background: '#fca5a5',
                        transition: 'width 240ms ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card chart-panel">
          <h2>Kitchen Order Pipeline</h2>
          <p className="chart-panel__sub">Current order distribution by stage</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {statusBreakdown.map((item) => {
              const pct = orders.length ? Math.round((item.count / orders.length) * 100) : 0;
              return (
                <div key={item.status} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ width: 92, fontSize: '0.8rem', fontWeight: 700 }}>{item.status}</div>
                  <div
                    style={{
                      flex: 1,
                      height: 10,
                      borderRadius: 99,
                      background: 'var(--color-ivory)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: item.status === 'CANCELLED' ? '#dc2626' : 'var(--color-gold)',
                      }}
                    />
                  </div>
                  <div style={{ width: 32, textAlign: 'right', fontWeight: 800, fontSize: '0.85rem' }}>
                    {item.count}
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', marginTop: '1.25rem', flexWrap: 'wrap' }}>
            <Link to="/admin/kitchen" className="btn btn-primary btn-sm">
              <ChefHat size={15} />
              Open Kitchen View
            </Link>
            <Link to="/admin/products" className="btn btn-outline btn-sm">
              Manage Menu &amp; Stock
              <ArrowRight size={14} />
            </Link>
          </div>
        </section>
      </div>

      <section className="card" style={{ overflow: 'hidden' }}>
        <div
          style={{
            padding: '1rem 1.2rem',
            borderBottom: '1px solid var(--color-border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.65rem',
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontSize: '1.25rem',
                color: 'var(--color-burgundy-dark)',
              }}
            >
              Recent Demo Orders
            </h2>
          </div>
          <Link to="/admin/orders" className="btn btn-outline btn-sm">
            View All Live Orders
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Table</th>
                <th>Items</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Order Status</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {orders.slice(0, 6).map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>{order.id}</strong>
                  </td>
                  <td>{formatTableLabel(order.tableNumber)}</td>
                  <td>
                    {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                  </td>
                  <td>
                    <strong>{formatCurrency(order.totalAmount)}</strong>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>{order.paymentMethod}</span>
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                  </td>
                  <td>
                    <OrderStatusBadge status={order.orderStatus} />
                  </td>
                  <td style={{ color: 'var(--color-muted)', fontSize: '0.82rem' }}>
                    {formatRelativeTime(order.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
