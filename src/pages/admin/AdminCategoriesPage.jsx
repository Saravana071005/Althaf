import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Check, X, Tags } from 'lucide-react';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useRestaurant } from '../../context/RestaurantContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function AdminCategoriesPage() {
  useDocumentTitle('Categories');
  const { categories, products, addCategory, renameCategory, deleteCategory } = useRestaurant();

  const [newCategory, setNewCategory] = useState('');
  const [editingCat, setEditingCat] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [deletingCat, setDeletingCat] = useState(null);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    if (addCategory(newCategory)) {
      setNewCategory('');
    }
  };

  const handleSaveRename = (oldName) => {
    if (renameCategory(oldName, editValue)) {
      setEditingCat(null);
      setEditValue('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <form
        onSubmit={handleAdd}
        className="card"
        style={{
          padding: '1.15rem 1.25rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: '0.85rem',
        }}
      >
        <div style={{ flex: 1, minWidth: 240 }}>
          <label htmlFor="new-category-input" className="form-label">
            Create New Menu Category
          </label>
          <input
            id="new-category-input"
            type="text"
            className="input-field"
            placeholder="e.g. Tandoor Breads, Desserts..."
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary">
          <Plus size={16} />
          Add Category
        </button>
      </form>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '1rem',
        }}
      >
        {categories.map((cat) => {
          const catProducts = products.filter((p) => p.category === cat);
          const availCount = catProducts.filter(
            (p) => p.stockStatus !== 'Unavailable' && p.availability !== false
          ).length;

          return (
            <div key={cat} className="card" style={{ padding: '1.15rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  marginBottom: '0.7rem',
                }}
              >
                {editingCat === cat ? (
                  <div style={{ display: 'flex', gap: '0.35rem', flex: 1 }}>
                    <input
                      type="text"
                      className="input-field"
                      style={{ padding: '0.38rem 0.6rem' }}
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      onClick={() => handleSaveRename(cat)}
                      aria-label="Save category name"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setEditingCat(null)}
                      aria-label="Cancel rename"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                      <Tags size={17} color="#6e1423" />
                      <h3
                        style={{
                          margin: 0,
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.15rem',
                          color: 'var(--color-burgundy-dark)',
                        }}
                      >
                        {cat}
                      </h3>
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingCat(cat);
                          setEditValue(cat);
                        }}
                        aria-label={`Rename ${cat}`}
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ color: '#b91c1c' }}
                        onClick={() => setDeletingCat(cat)}
                        aria-label={`Delete ${cat}`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div style={{ fontSize: '0.86rem', color: 'var(--color-muted)' }}>
                <strong>{catProducts.length}</strong>{' '}
                {catProducts.length === 1 ? 'dish' : 'dishes'} •{' '}
                <span style={{ color: '#15803d', fontWeight: 600 }}>
                  {availCount} available
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(deletingCat)}
        title="Delete Category?"
        message={
          deletingCat
            ? `Delete category "${deletingCat}"? Categories with existing products cannot be deleted until their dishes are moved.`
            : ''
        }
        confirmLabel="Delete Category"
        variant="danger"
        onConfirm={() => {
          if (deletingCat) deleteCategory(deletingCat);
          setDeletingCat(null);
        }}
        onCancel={() => setDeletingCat(null)}
      />
    </div>
  );
}
