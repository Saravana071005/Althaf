import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Check, X } from 'lucide-react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import { AvailabilityBadge, DietIndicator } from '../../components/common/StatusBadges';
import ProductFormModal from '../../components/admin/ProductFormModal';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatCurrency } from '../../utils/formatters';

export default function AdminProductsPage() {
  useDocumentTitle('Product & Stock Management');
  const {
    products,
    categories,
    addProduct,
    updateProduct,
    deleteProduct,
    setProductStockStatus,
  } = useRestaurant();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);

  const [inlinePriceId, setInlinePriceId] = useState(null);
  const [inlinePriceVal, setInlinePriceVal] = useState('');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      const matchCat = selectedCategory === 'All' || p.category === selectedCategory;
      const matchStock = stockFilter === 'All' || p.stockStatus === stockFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchStock && matchQuery;
    });
  }, [products, searchQuery, selectedCategory, stockFilter]);

  const handleSaveModal = (payload) => {
    if (editingProduct) {
      updateProduct(editingProduct.id, payload);
    } else {
      addProduct(payload);
    }
    setFormOpen(false);
    setEditingProduct(null);
  };

  const startInlinePriceEdit = (product) => {
    setInlinePriceId(product.id);
    setInlinePriceVal(String(product.price));
  };

  const saveInlinePrice = (productId) => {
    const parsed = Number(inlinePriceVal);
    if (Number.isFinite(parsed) && parsed > 0) {
      updateProduct(productId, { price: parsed });
    }
    setInlinePriceId(null);
  };

  return (
    <div>
      <div
        className="card"
        style={{
          padding: '1.05rem 1.2rem',
          marginBottom: '1.2rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.85rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', flex: 1 }}>
          <div className="search-input-wrap" style={{ maxWidth: 320 }}>
            <Search size={16} className="search-input-wrap__icon" />
            <input
              type="search"
              className="input-field search-input-wrap__input"
              placeholder="Search dishes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="select-field"
            style={{ width: 'auto', minWidth: 165 }}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            className="select-field"
            style={{ width: 'auto', minWidth: 165 }}
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="All">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Limited Stock">Limited Stock</option>
            <option value="Unavailable">Unavailable</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingProduct(null);
            setFormOpen(true);
          }}
        >
          <Plus size={17} />
          Add Product
        </button>
      </div>

      {filteredProducts.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No products match your filter"
          description="Adjust your search or filter selections, or add a new dish to the menu."
          action={
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setStockFilter('All');
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Dish</th>
                  <th>Category</th>
                  <th>Price (INR)</th>
                  <th>Availability</th>
                  <th>Instant Stock Control</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          style={{
                            width: 60,
                            height: 46,
                            borderRadius: 8,
                            objectFit: 'cover',
                            flexShrink: 0,
                          }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                            <DietIndicator isVeg={product.isVeg} />
                            <strong style={{ color: 'var(--color-burgundy-dark)' }}>
                              {product.name}
                            </strong>
                          </div>
                          <div
                            style={{
                              fontSize: '0.79rem',
                              color: 'var(--color-muted)',
                              maxWidth: 185,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {product.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-gold">{product.category}</span>
                    </td>
                    <td>
                      {inlinePriceId === product.id ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <input
                            type="number"
                            min="1"
                            className="input-field"
                            style={{ width: 88, padding: '0.32rem 0.5rem' }}
                            value={inlinePriceVal}
                            onChange={(e) => setInlinePriceVal(e.target.value)}
                            aria-label={`New price for ${product.name}`}
                          />
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            onClick={() => saveInlinePrice(product.id)}
                            aria-label="Save price"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setInlinePriceId(null)}
                            aria-label="Cancel price edit"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startInlinePriceEdit(product)}
                          title="Click to quick-edit price"
                          style={{
                            border: '1px dashed var(--color-border-strong)',
                            background: 'var(--color-ivory)',
                            borderRadius: 6,
                            padding: '0.28rem 0.6rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            color: 'var(--color-charcoal)',
                          }}
                        >
                          {formatCurrency(product.price)}
                        </button>
                      )}
                    </td>
                    <td>
                      <AvailabilityBadge
                        stockStatus={product.stockStatus}
                        availability={product.availability}
                      />
                    </td>
                    <td>
                      <select
                        className="select-field"
                        style={{ width: 'auto', minWidth: 140, padding: '0.36rem 0.6rem', fontSize: '0.84rem' }}
                        value={product.stockStatus}
                        onChange={(e) => setProductStockStatus(product.id, e.target.value)}
                        aria-label={`Change availability for ${product.name}`}
                      >
                        <option value="Available">Available</option>
                        <option value="Limited Stock">Limited Stock</option>
                        <option value="Unavailable">Unavailable</option>
                      </select>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setEditingProduct(product);
                            setFormOpen(true);
                          }}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeletingProduct(product)}
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ProductFormModal
        open={formOpen}
        initialProduct={editingProduct}
        categories={categories}
        defaultImage={products[0]?.image || ''}
        onSave={handleSaveModal}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        title="Delete Menu Product?"
        message={
          deletingProduct
            ? `Remove "${deletingProduct.name}" from the menu? Previously placed orders containing this item will retain their historical record.`
            : ''
        }
        confirmLabel="Delete Product"
        variant="danger"
        onConfirm={() => {
          if (deletingProduct) deleteProduct(deletingProduct.id);
          setDeletingProduct(null);
        }}
        onCancel={() => setDeletingProduct(null)}
      />
    </div>
  );
}
