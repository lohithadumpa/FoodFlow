import { useMemo, useState } from 'react';
import SmartImage from '../../components/SmartImage';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import EmptyState from '../../components/EmptyState';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { catalogApi, ownerApi } from '../../services/api';
import { categoryEmoji, formatCurrency } from '../../utils/format';

function FoodFormModal({ food, categories, onClose, onSaved }) {
  const isEdit = Boolean(food?.id);
  const [form, setForm] = useState({
    name: food?.name || '',
    price: food?.price != null ? String(food.price) : '',
    category: food?.category || '',
    description: food?.description || '',
    imageUrl: food?.imageUrl || '',
    available: food?.available ?? true,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Dish name must be at least 2 characters.';
    if (form.category.trim().length < 2) {
      errs.category = 'Category is required — pick one from the list or type a new one.';
    }
    const price = Number(form.price);
    if (form.price === '' || Number.isNaN(price) || price <= 0 || price > 100000) {
      errs.price = 'Enter a price between ₹0.01 and ₹1,00,000.';
    }
    if (form.imageUrl.trim() && !/^https?:\/\/.+/i.test(form.imageUrl.trim())) {
      errs.imageUrl = 'Image URL must start with http:// or https://.';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      price: Number(price.toFixed(2)),
      category: form.category.trim(),
      imageUrl: form.imageUrl.trim() || null,
      available: form.available,
    };

    try {
      const saved = isEdit
        ? await ownerApi.updateFood(food.id, payload)
        : await ownerApi.addFood(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      else setFormError(err.message || 'Could not save this dish.');
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEdit ? `Edit ${food.name}` : 'Add a new dish'}
      subtitle={
        isEdit
          ? 'Update the details customers see on your menu.'
          : 'This dish will appear on your menu right away.'
      }
      onClose={saving ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="food-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add dish'}
          </button>
        </>
      }
    >
      <form id="food-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="food-form-name">
              Dish name <span className="required">*</span>
            </label>
            <input
              id="food-form-name"
              className={`input${errors.name ? ' input-error' : ''}`}
              placeholder="e.g. Paneer Butter Masala"
              maxLength={150}
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          <div className="field">
            <label htmlFor="food-form-category">
              Category <span className="required">*</span>
            </label>
            <input
              id="food-form-category"
              list="food-form-category-options"
              className={`input${errors.category ? ' input-error' : ''}`}
              placeholder="Pick one or type a new category"
              maxLength={80}
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
            />
            <datalist id="food-form-category-options">
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name} />
              ))}
            </datalist>
            {errors.category ? (
              <p className="field-error">{errors.category}</p>
            ) : (
              <p className="field-hint">Choose an existing category or invent a new one.</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="food-form-price">
              Price (₹) <span className="required">*</span>
            </label>
            <input
              id="food-form-price"
              type="number"
              min="0.01"
              max="100000"
              step="0.01"
              className={`input${errors.price ? ' input-error' : ''}`}
              placeholder="e.g. 249"
              value={form.price}
              onChange={(event) => update('price', event.target.value)}
            />
            {errors.price && <p className="field-error">{errors.price}</p>}
          </div>

          <div className="field">
            <label htmlFor="food-form-image">Image URL</label>
            <input
              id="food-form-image"
              type="url"
              className={`input${errors.imageUrl ? ' input-error' : ''}`}
              placeholder="https://… (optional)"
              maxLength={500}
              value={form.imageUrl}
              onChange={(event) => update('imageUrl', event.target.value)}
            />
            {errors.imageUrl && <p className="field-error">{errors.imageUrl}</p>}
          </div>

          <div className="field field-full">
            <label htmlFor="food-form-description">Description</label>
            <textarea
              id="food-form-description"
              rows={3}
              maxLength={1000}
              className={`input${errors.description ? ' input-error' : ''}`}
              placeholder="What makes this dish delicious? Ingredients, spice level, portion size…"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
            />
            {errors.description ? (
              <p className="field-error">{errors.description}</p>
            ) : (
              <p className="field-hint">{form.description.length}/1000 characters</p>
            )}
          </div>

          <label className="checkbox-field field-full">
            <input
              type="checkbox"
              checked={form.available}
              onChange={(event) => update('available', event.target.checked)}
            />
            <span>Available to order right now</span>
          </label>

          <div className="field field-full">
            <span className="field-label">Menu card preview</span>
            <div className="food-preview">
              <SmartImage
                src={form.imageUrl.trim()}
                alt={form.name || 'Dish preview'}
                className="food-preview-img"
              />
              <div className="food-preview-info">
                <strong>{form.name.trim() || 'Dish name'}</strong>
                <span>{form.category.trim() || 'Category'}</span>
                <em>
                  {form.price && !Number.isNaN(Number(form.price))
                    ? formatCurrency(Number(form.price))
                    : '₹0.00'}
                </em>
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}

export default function OwnerMenu() {
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => ownerApi.menu(), []);
  const categoriesState = useFetch(() => catalogApi.foodCategories(), []);
  const profileState = useFetch(() => ownerApi.getProfile(), []);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [formModal, setFormModal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [togglingId, setTogglingId] = useState(null);

  const menu = useMemo(() => data || [], [data]);
  const categories = categoriesState.data || [];
  const status = profileState.data?.status;
  const editable = !status || (status !== 'SUSPENDED' && status !== 'REJECTED');

  const menuCategories = useMemo(
    () => Array.from(new Set(menu.map((item) => item.category).filter(Boolean))),
    [menu],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return menu.filter((item) => {
      const matchesCategory = category === 'All' || item.category === category;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.category || '').toLowerCase().includes(query) ||
        (item.description || '').toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [menu, search, category]);

  async function handleToggle(food) {
    setTogglingId(food.id);
    try {
      await ownerApi.setAvailability(food.id, !food.available);
      toast.success(`${food.name} is now ${food.available ? 'unavailable' : 'available'}.`);
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not update availability.');
    } finally {
      setTogglingId(null);
    }
  }

  function handleSaved(_saved, isEdit) {
    setFormModal(null);
    toast.success(isEdit ? 'Dish updated successfully.' : 'Dish added to your menu.');
    reload();
  }

  async function handleDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await ownerApi.deleteFood(deleting.id);
      toast.success(`${deleting.name} removed from your menu.`);
      setDeleting(null);
      reload();
    } catch (err) {
      setDeleteError(err.message || 'Could not delete this dish.');
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Menu management</span>
          <h2 className="dash-page-title">Menu</h2>
          <p className="page-subtitle">
            Add dishes, update prices and control what&apos;s available for customers today.
          </p>
        </div>
        <div className="page-head-actions">
          <button type="button" className="btn btn-outline btn-sm" onClick={reload} disabled={loading}>
            {loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setFormModal({ food: null })}
            disabled={!editable}
          >
            + Add dish
          </button>
        </div>
      </div>

      {status === 'PENDING' && (
        <div className="alert alert-warning">
          <strong>Heads up:</strong> your restaurant is still awaiting admin approval. Dishes you add
          now are saved and go live together with your listing.
        </div>
      )}
      {(status === 'SUSPENDED' || status === 'REJECTED') && (
        <div className="alert alert-danger">
          Menu editing is unavailable while your restaurant is{' '}
          {status === 'SUSPENDED' ? 'suspended' : 'rejected'}. Contact support@foodflow.com for help.
        </div>
      )}

      {loading && !data ? (
        <PageLoader label="Loading your menu…" />
      ) : error ? (
        <ErrorState title="Couldn't load your menu" message={error} onRetry={reload} />
      ) : (
        <section className="card card-pad">
          <div className="menu-toolbar">
            <div className="search-field">
              <span aria-hidden="true">🔍</span>
              <label htmlFor="menu-manage-search" className="sr-only">
                Search your menu
              </label>
              <input
                id="menu-manage-search"
                type="search"
                placeholder="Search dishes or categories…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setSearch('')}
                  aria-label="Clear menu search"
                >
                  ×
                </button>
              )}
            </div>
            {menuCategories.length > 0 && (
              <div className="chip-row" role="group" aria-label="Filter menu by category">
                <button
                  type="button"
                  className={`chip${category === 'All' ? ' active' : ''}`}
                  onClick={() => setCategory('All')}
                >
                  All
                </button>
                {menuCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`chip${category === cat ? ' active' : ''}`}
                    onClick={() => setCategory(cat)}
                  >
                    {categoryEmoji(cat)} {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {menu.length === 0 ? (
            <EmptyState
              icon="🍽️"
              title="Your menu is empty"
              message="Add your first dish so customers know what's cooking."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setFormModal({ food: null })}
                  disabled={!editable}
                >
                  + Add your first dish
                </button>
              }
            />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon="🔍"
              title="No dishes match your filters"
              message="Try another search or category."
              action={
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setSearch('');
                    setCategory('All');
                  }}
                >
                  Reset filters
                </button>
              }
            />
          ) : (
            <div className="menu-manage-list">
              {filtered.map((food) => {
                const busy = togglingId === food.id;
                return (
                  <div
                    key={food.id}
                    className={`menu-manage-row${food.available ? '' : ' menu-manage-row-off'}`}
                  >
                    <SmartImage src={food.imageUrl} alt={food.name} className="menu-manage-img" />
                    <div className="menu-manage-info">
                      <div className="menu-manage-title-row">
                        <h3>{food.name}</h3>
                        <span className="badge badge-gray">
                          {categoryEmoji(food.category)} {food.category}
                        </span>
                      </div>
                      {food.description && <p className="menu-manage-desc">{food.description}</p>}
                    </div>
                    <div className="menu-manage-price">{formatCurrency(food.price)}</div>
                    <div className="menu-manage-toggle">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={food.available}
                        aria-label={`Toggle availability for ${food.name}`}
                        className={`switch${food.available ? ' on' : ''}`}
                        onClick={() => handleToggle(food)}
                        disabled={busy || !editable}
                      >
                        <span className="switch-knob" aria-hidden="true" />
                      </button>
                      <span className={`switch-label${food.available ? '' : ' off'}`}>
                        {busy ? 'Saving…' : food.available ? 'Available' : 'Unavailable'}
                      </span>
                    </div>
                    <div className="menu-manage-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setFormModal({ food })}
                        disabled={!editable}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => {
                          setDeleteError('');
                          setDeleting(food);
                        }}
                        disabled={!editable}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="report-note">
            <span aria-hidden="true">ℹ️</span> Price changes only apply to future orders — orders
            already placed keep the price at the time of checkout. Unavailable dishes stay on your
            menu but customers can&apos;t order them.
          </p>
        </section>
      )}

      {formModal && (
        <FoodFormModal
          key={formModal.food?.id || 'new'}
          food={formModal.food}
          categories={categories}
          onClose={() => setFormModal(null)}
          onSaved={handleSaved}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this dish?"
          message={`“${deleting.name}” will be removed from your menu, customer carts and favorites. Dishes that appear in past orders can't be deleted — mark them unavailable instead.`}
          confirmLabel="Delete dish"
          tone="danger"
          busy={deleteBusy}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        >
          {deleteError && <p className="field-error">{deleteError}</p>}
        </ConfirmDialog>
      )}
    </div>
  );
}
