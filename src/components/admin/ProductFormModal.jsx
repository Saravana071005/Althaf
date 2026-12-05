import React, { useEffect, useState } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { compressImageFile } from '../../utils/storage';
import '../common/CommonModals.css';

export default function ProductFormModal({
  open,
  initialProduct,
  categories,
  defaultImage,
  onSave,
  onClose,
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Rice');
  const [price, setPrice] = useState('');
  const [stockStatus, setStockStatus] = useState('Available');
  const [isVeg, setIsVeg] = useState(false);
  const [image, setImage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialProduct) {
      setName(initialProduct.name || '');
      setDescription(initialProduct.description || '');
      setCategory(initialProduct.category || categories[0] || 'Rice');
      setPrice(String(initialProduct.price ?? ''));
      setStockStatus(initialProduct.stockStatus || 'Available');
      setIsVeg(Boolean(initialProduct.isVeg));
      setImage(initialProduct.image || defaultImage || '');
    } else {
      setName('');
      setDescription('');
      setCategory(categories[0] || 'Rice');
      setPrice('');
      setStockStatus('Available');
      setIsVeg(false);
      setImage(defaultImage || '');
    }
    setErrorMsg('');
  }, [open, initialProduct, categories, defaultImage]);

  if (!open) return null;

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file);
      setImage(dataUrl);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to process image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Product name is required.');
      return;
    }
    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setErrorMsg('Please enter a valid price in INR greater than 0.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Please provide a brief dish description.');
      return;
    }

    onSave({
      name: name.trim(),
      description: description.trim(),
      category,
      price: parsedPrice,
      stockStatus,
      isVeg,
      image: image || defaultImage,
    });
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
      <form className="modal-card" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h3 id="product-modal-title" className="modal-title">
            {initialProduct ? 'Edit Menu Product' : 'Add New Menu Product'}
          </h3>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
          {errorMsg ? (
            <div
              style={{
                padding: '0.65rem 0.9rem',
                borderRadius: 8,
                background: '#fee2e2',
                color: '#b91c1c',
                fontSize: '0.86rem',
                fontWeight: 600,
              }}
            >
              {errorMsg}
            </div>
          ) : null}

          <div>
            <label htmlFor="prod-name" className="form-label">
              Product Name *
            </label>
            <input
              id="prod-name"
              type="text"
              className="input-field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Special Chicken Biryani"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div>
              <label htmlFor="prod-category" className="form-label">
                Category *
              </label>
              <select
                id="prod-category"
                className="select-field"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prod-price" className="form-label">
                Price (INR ₹) *
              </label>
              <input
                id="prod-price"
                type="number"
                min="1"
                step="1"
                className="input-field"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="190"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div>
              <label htmlFor="prod-stock" className="form-label">
                Availability Status
              </label>
              <select
                id="prod-stock"
                className="select-field"
                value={stockStatus}
                onChange={(e) => setStockStatus(e.target.value)}
              >
                <option value="Available">Available</option>
                <option value="Limited Stock">Limited Stock</option>
                <option value="Unavailable">Unavailable</option>
              </select>
            </div>

            <div>
              <span className="form-label">Dietary Classification</span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className={`filter-pill ${!isVeg ? 'filter-pill--active' : ''}`}
                  onClick={() => setIsVeg(false)}
                >
                  Non-Veg
                </button>
                <button
                  type="button"
                  className={`filter-pill ${isVeg ? 'filter-pill--active' : ''}`}
                  onClick={() => setIsVeg(true)}
                >
                  Pure Veg
                </button>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="prod-desc" className="form-label">
              Description *
            </label>
            <textarea
              id="prod-desc"
              rows={2}
              className="textarea-field"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short appetizing description for customers..."
            />
          </div>

          <div>
            <span className="form-label">Product Image (Browser Preview &amp; LocalStorage)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <div
                style={{
                  width: 112,
                  height: 84,
                  borderRadius: 10,
                  overflow: 'hidden',
                  border: '1px solid var(--color-border-strong)',
                  background: 'var(--color-ivory)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {image ? (
                  <img
                    src={image}
                    alt="Product preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <ImageIcon size={24} color="#6f6669" />
                )}
              </div>

              <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={15} />
                {uploading ? 'Processing Image...' : 'Upload Food Photo'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={uploading}>
            Save Changes
          </button>
        </div>
      </form>
    </div>
  );
}
