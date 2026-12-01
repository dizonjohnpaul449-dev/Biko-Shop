import { useCallback, useEffect, useMemo, useState } from 'react';
import './App.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:6543/api';

const emptyForm = {
  product_name: '',
  category_id: '',
  description: '',
  unit_price: '',
};

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [productToDelete, setProductToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [page, setPage] = useState(window.location.hash);
  const isCategories = page === '#categories';

  useEffect(() => {
    const handleHashChange = () => setPage(window.location.hash);
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const viewCategory = (categoryId) => {
    setCategoryFilter(String(categoryId));
    setSearch('');
    window.location.hash = 'products';
  };

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || `Request failed (${response.status})`);
    }

    return data;
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [productData, categoryData] = await Promise.all([
        request('/products'),
        request('/categories'),
      ]);

      setProducts(Array.isArray(productData) ? productData : productData.products || []);
      setCategories(Array.isArray(categoryData) ? categoryData : categoryData.categories || []);
    } catch (err) {
      setError(`${err.message}. Check that your Express server and Supabase connection are running.`);
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return [...products]
      .filter((product) => {
        const matchesSearch =
          !term ||
          product.product_name?.toLowerCase().includes(term) ||
          product.description?.toLowerCase().includes(term) ||
          product.category_name?.toLowerCase().includes(term);

        const matchesCategory =
          categoryFilter === 'all' ||
          String(product.category_id) === String(categoryFilter);

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => Number(b.product_id) - Number(a.product_id));
  }, [products, search, categoryFilter]);

  const formatPrice = (price) =>
    new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP',
      minimumFractionDigits: 2,
    }).format(Number(price || 0));

  const openAddForm = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setShowForm(true);
    setSuccess('');
  };

  const openEditForm = (product) => {
    setEditingId(product.product_id);
    setFormData({
      product_name: product.product_name || '',
      category_id: String(product.category_id ?? ''),
      description: product.description || '',
      unit_price: String(product.unit_price ?? ''),
    });
    setShowForm(true);
    setSelectedProduct(null);
    setSuccess('');
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
    setFormData(emptyForm);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const price = Number(formData.unit_price);

    if (!formData.product_name.trim()) {
      setError('Enter a product name.');
      return;
    }
    if (formData.product_name.trim().length > 100) {
      setError('Product name must be 100 characters or fewer.');
      return;
    }
    if (!formData.category_id) {
      setError('Select a category.');
      return;
    }
    if (formData.description.length > 255) {
      setError('Description must be 255 characters or fewer.');
      return;
    }
    if (formData.unit_price === '' || !Number.isFinite(price) || price < 0) {
      setError('Enter a valid price of zero or higher.');
      return;
    }

    const payload = {
      product_name: formData.product_name.trim(),
      category_id: Number(formData.category_id),
      description: formData.description.trim(),
      unit_price: price,
    };

    setSaving(true);

    try {
      if (editingId) {
        await request(`/products/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccess('Product updated successfully.');
      } else {
        await request('/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccess('Product added successfully.');
      }

      setShowForm(false);
      setEditingId(null);
      setFormData(emptyForm);
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to save the product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (product) => {
    setError('');
    setSuccess('');
    setProductToDelete(product);
  };

  const confirmDelete = async () => {
    const product = productToDelete;
    setDeleting(true);
    setError('');

    try {
      await request(`/products/${product.product_id}`, { method: 'DELETE' });
      setProducts((current) =>
        current.filter((item) => item.product_id !== product.product_id)
      );
      setSelectedProduct(null);
      setSuccess('Product deleted successfully.');
    } catch (err) {
      setError(err.message || 'Unable to delete the product.');
    } finally {
      setProductToDelete(null);
      setDeleting(false);
    }
  };

  const openDetails = async (product) => {
    setError('');
    try {
      const detail = await request(`/products/${product.product_id}`);
      setSelectedProduct(detail.product || detail);
    } catch {
      // The list already contains the product details, so keep the detail view usable.
      setSelectedProduct(product);
    }
  };

  const totalValue = products.reduce(
    (sum, product) => sum + Number(product.unit_price || 0),
    0
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">B</div>
          <div>
            <strong>Biko Shop</strong>
            <span>ADMINISTRATION</span>
          </div>
        </div>

        <div className="sidebar-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <a className={`nav-link ${isCategories ? '' : 'active'}`} href="#products">
            <span className="nav-icon">▦</span> Products
          </a>
          <a className={`nav-link ${isCategories ? 'active' : ''}`} href="#categories">
            <span className="nav-icon">◇</span> Categories
          </a>
        </nav>

        <div className="sidebar-note">
          <span className="note-dot" />
          <div>
            <strong>Product management</strong>
            <p>Manage your Filipino delicacies in one place.</p>
          </div>
        </div>

        <div className="sidebar-footer">A TASTE OF FILIPINO TRADITION</div>
      </aside>

      <main className="main-content" id="products">
        <header className="topbar">
          <div>
            <p className="eyebrow">BIKO SHOP / INVENTORY</p>
            <h1>{isCategories ? 'Categories' : 'Product Management'}</h1>
            <p className="page-subtitle">
              {isCategories ? 'View your categories and their products.' : 'Manage your products, categories, and prices.'}
            </p>
          </div>
          {!isCategories && (
            <button className="button button-primary" onClick={openAddForm}>
              <span aria-hidden="true">＋</span> Add Product
            </button>
          )}
        </header>

        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button className="alert-close" onClick={() => setError('')} aria-label="Dismiss error">×</button>
          </div>
        )}

        {success && (
          <div className="alert alert-success" role="status">
            <span>{success}</span>
            <button className="alert-close" onClick={() => setSuccess('')} aria-label="Dismiss message">×</button>
          </div>
        )}

        <section className="stats-grid" aria-label="Product summary">
          <article className="stat-card">
            <div className="stat-icon">▦</div>
            <div>
              <span className="stat-label">Total products</span>
              <strong>{products.length}</strong>
            </div>
          </article>
          <article className="stat-card">
            <div className="stat-icon">◇</div>
            <div>
              <span className="stat-label">Categories</span>
              <strong>{categories.length}</strong>
            </div>
          </article>
          <article className="stat-card">
            <div className="stat-icon">₱</div>
            <div>
              <span className="stat-label">Combined listed prices</span>
              <strong>{formatPrice(totalValue)}</strong>
            </div>
          </article>
        </section>

        {isCategories ? (
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">CATALOG</p>
              <h2>All categories</h2>
            </div>
            <button className="button button-outline" onClick={loadData} disabled={loading}>
              ↻ Refresh
            </button>
          </div>

          {loading ? (
            <div className="state-panel">
              <div className="loader" />
              <p>Loading categories...</p>
            </div>
          ) : categories.length === 0 ? (
            <div className="state-panel">
              <h3>No categories to show</h3>
            </div>
          ) : (
            <div className="category-grid">
              {categories.map((category) => {
                const count = products.filter(
                  (product) => String(product.category_id) === String(category.category_id)
                ).length;

                return (
                  <article className="category-card" key={category.category_id}>
                    <h3>{category.category_name}</h3>
                    <p>{count} {count === 1 ? 'product' : 'products'}</p>
                    <button className="button button-outline" onClick={() => viewCategory(category.category_id)}>
                      View products
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
        ) : (
        <section className="content-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">CATALOG</p>
              <h2>Products</h2>
              <p className="muted">View and manage the products stored in your database.</p>
            </div>
            <button className="button button-outline" onClick={loadData} disabled={loading}>
              ↻ Refresh
            </button>
          </div>

          <div className="toolbar">
            <label className="search-box">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search products"
              />
            </label>

            <label className="filter-control">
              <span>Category</span>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category.category_id} value={category.category_id}>
                    {category.category_name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loading ? (
            <div className="state-panel">
              <div className="loader" />
              <p>Loading products from Supabase...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="state-panel">
              <div className="empty-icon">⌕</div>
              <h3>{products.length === 0 ? 'No products yet' : 'No results found'}</h3>
              <p>
                {products.length === 0
                  ? 'Add your first Biko Shop product to get started.'
                  : 'Try another search term or category filter.'}
              </p>
              {products.length === 0 && (
                <button className="button button-primary" onClick={openAddForm}>Add Product</button>
              )}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>CATEGORY</th>
                    <th>DESCRIPTION</th>
                    <th>UNIT PRICE</th>
                    <th className="actions-heading">ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.product_id}>
                      <td>
                        <button className="product-name" onClick={() => openDetails(product)}>
                          {product.product_name}
                        </button>
                        <span className="product-id">ID: {product.product_id}</span>
                      </td>
                      <td>
                        <span className="category-pill">
                          {product.category_name || categories.find(
                            (category) => Number(category.category_id) === Number(product.category_id)
                          )?.category_name || 'Uncategorized'}
                        </span>
                      </td>
                      <td className="description-cell">{product.description || '—'}</td>
                      <td className="price-cell">{formatPrice(product.unit_price)}</td>
                      <td>
                        <div className="row-actions">
                          <button className="icon-button" onClick={() => openEditForm(product)} aria-label={`Edit ${product.product_name}`} title="Edit">✎</button>
                          <button className="icon-button danger" onClick={() => handleDelete(product)} aria-label={`Delete ${product.product_name}`} title="Delete">⌫</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="table-footer">
            <span>Showing {filteredProducts.length} of {products.length} products</span>
            <span>Sorted by newest first</span>
          </div>
        </section>
        )}

        <footer className="page-footer">BIKO SHOP <span>•</span> FRESHLY MADE, LOCALLY LOVED</footer>
      </main>

      {showForm && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section className="modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">{editingId ? 'UPDATE CATALOG' : 'NEW CATALOG ITEM'}</p>
                <h2 id="form-title">{editingId ? 'Edit Product' : 'Add Product'}</h2>
              </div>
              <button className="modal-close" onClick={closeForm} aria-label="Close form">×</button>
            </div>

            <form onSubmit={handleSubmit} className="product-form">
              <div className="field">
                <label htmlFor="product_name">Product name <span>*</span></label>
                <input
                  id="product_name"
                  name="product_name"
                  type="text"
                  maxLength="100"
                  value={formData.product_name}
                  onChange={handleChange}
                  placeholder="e.g. Classic Biko Slice"
                  required
                />
                <small>Maximum 100 characters.</small>
              </div>

              <div className="field">
                <label htmlFor="category_id">Category <span>*</span></label>
                <select
                  id="category_id"
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a category</option>
                  {categories.map((category) => (
                    <option key={category.category_id} value={category.category_id}>
                      {category.category_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  name="description"
                  maxLength="255"
                  rows="3"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe this product..."
                />
                <small>Maximum 255 characters.</small>
              </div>

              <div className="field">
                <label htmlFor="unit_price">Unit price (₱) <span>*</span></label>
                <input
                  id="unit_price"
                  name="unit_price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.unit_price}
                  onChange={handleChange}
                  placeholder="0.00"
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={closeForm} disabled={saving}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {productToDelete && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !deleting) setProductToDelete(null);
        }}>
          <section
            className="modal confirm-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            aria-describedby="delete-message"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !deleting) setProductToDelete(null);
            }}
          >
            <div className="confirm-icon" aria-hidden="true">!</div>
            <h2 id="delete-title">Delete product?</h2>
            <p id="delete-message">
              <strong>{productToDelete.product_name}</strong> will be permanently deleted.
              This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="button button-outline" onClick={() => setProductToDelete(null)} disabled={deleting} autoFocus>Cancel</button>
              <button className="button button-danger" onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </section>
        </div>
      )}

      {selectedProduct && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedProduct(null);
        }}>
          <section className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
            <div className="modal-heading">
              <div>
                <p className="eyebrow">PRODUCT DETAILS</p>
                <h2 id="detail-title">{selectedProduct.product_name}</h2>
              </div>
              <button className="modal-close" onClick={() => setSelectedProduct(null)} aria-label="Close details">×</button>
            </div>
            <dl className="detail-list">
              <div><dt>Product ID</dt><dd>{selectedProduct.product_id}</dd></div>
              <div><dt>Category</dt><dd>{selectedProduct.category_name || categories.find((item) => Number(item.category_id) === Number(selectedProduct.category_id))?.category_name || 'Uncategorized'}</dd></div>
              <div><dt>Description</dt><dd>{selectedProduct.description || 'No description provided.'}</dd></div>
              <div><dt>Unit price</dt><dd>{formatPrice(selectedProduct.unit_price)}</dd></div>
            </dl>
            <div className="modal-actions">
              <button className="button button-outline" onClick={() => setSelectedProduct(null)}>Close</button>
              <button className="button button-primary" onClick={() => openEditForm(selectedProduct)}>Edit Product</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
