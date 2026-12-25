import { useState } from 'react';
import SmartImage from '../../components/SmartImage';
import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import StatusBadge from '../../components/StatusBadge';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { catalogApi, ownerApi } from '../../services/api';
import { formatCurrency, restaurantStatusMeta } from '../../utils/format';

const PHONE_RE = /^[0-9+\-\s]{10,20}$/;

function OwnerProfileForm({ initial, categories, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: initial.name || '',
    description: initial.description || '',
    cuisine: initial.cuisine || '',
    imageUrl: initial.imageUrl || '',
    address: initial.address || '',
    city: initial.city || '',
    phone: initial.phone || '',
    deliveryFee: initial.deliveryFee != null ? String(initial.deliveryFee) : '0',
    deliveryTimeMinutes:
      initial.deliveryTimeMinutes != null ? String(initial.deliveryTimeMinutes) : '30',
    category: initial.category || '',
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
    if (form.name.trim().length < 2) errs.name = 'Restaurant name must be at least 2 characters.';
    if (!form.address.trim()) errs.address = 'Address is required.';
    const fee = Number(form.deliveryFee);
    if (form.deliveryFee === '' || Number.isNaN(fee) || fee < 0 || fee > 500) {
      errs.deliveryFee = 'Delivery fee must be between ₹0 and ₹500.';
    }
    const time = Number(form.deliveryTimeMinutes);
    if (
      form.deliveryTimeMinutes === '' ||
      !Number.isInteger(time) ||
      time < 5 ||
      time > 240
    ) {
      errs.deliveryTimeMinutes = 'Delivery time must be a whole number between 5 and 240 minutes.';
    }
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) {
      errs.phone = 'Enter a valid phone number (10–20 characters).';
    }
    if (form.imageUrl.trim() && !/^https?:\/\/.+/i.test(form.imageUrl.trim())) {
      errs.imageUrl = 'Image URL must start with http:// or https://.';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setFormError('Please fix the highlighted fields before saving.');
      return;
    }

    setSaving(true);
    setErrors({});
    setFormError('');

    try {
      const updated = await ownerApi.updateProfile({
        name: form.name.trim(),
        description: form.description.trim() || null,
        cuisine: form.cuisine.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
        address: form.address.trim(),
        city: form.city.trim() || null,
        phone: form.phone.trim() || null,
        deliveryFee: Number(fee.toFixed(2)),
        deliveryTimeMinutes: Number(form.deliveryTimeMinutes),
        category: form.category || null,
      });
      setForm({
        name: updated.name || '',
        description: updated.description || '',
        cuisine: updated.cuisine || '',
        imageUrl: updated.imageUrl || '',
        address: updated.address || '',
        city: updated.city || '',
        phone: updated.phone || '',
        deliveryFee: updated.deliveryFee != null ? String(updated.deliveryFee) : '0',
        deliveryTimeMinutes:
          updated.deliveryTimeMinutes != null ? String(updated.deliveryTimeMinutes) : '30',
        category: updated.category || '',
      });
      toast.success('Restaurant profile updated.');
      if (onSaved) onSaved();
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      else setFormError(err.message || 'Could not update your restaurant profile.');
      toast.error(err.message || 'Could not update your restaurant profile.');
    } finally {
      setSaving(false);
    }
  }

  const hasCurrentCategory =
    !form.category || categories.some((category) => category.name === form.category);

  return (
    <section className="card card-pad owner-profile-form">
      <div className="section-head section-head-sm">
        <div>
          <h3 className="h3">Edit restaurant details</h3>
          <p className="muted-text">
            These details power your storefront card, menu page and customer receipts.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}

        <div className="form-grid">
          <div className="field">
            <label htmlFor="owner-name">
              Restaurant name <span className="required">*</span>
            </label>
            <input
              id="owner-name"
              className={`input${errors.name ? ' input-error' : ''}`}
              maxLength={150}
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
            />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>

          <div className="field">
            <label htmlFor="owner-cuisine">Cuisine</label>
            <input
              id="owner-cuisine"
              className={`input${errors.cuisine ? ' input-error' : ''}`}
              placeholder="e.g. North Indian • Biryani"
              maxLength={150}
              value={form.cuisine}
              onChange={(event) => update('cuisine', event.target.value)}
            />
            {errors.cuisine && <p className="field-error">{errors.cuisine}</p>}
          </div>

          <div className="field">
            <label htmlFor="owner-category">Restaurant category</label>
            <select
              id="owner-category"
              className={`input${errors.category ? ' input-error' : ''}`}
              value={form.category}
              onChange={(event) => update('category', event.target.value)}
            >
              <option value="">No category</option>
              {!hasCurrentCategory && <option value={form.category}>{form.category}</option>}
              {categories.map((category) => (
                <option key={category.id} value={category.name}>
                  {category.name}
                </option>
              ))}
            </select>
            {errors.category && <p className="field-error">{errors.category}</p>}
          </div>

          <div className="field">
            <label htmlFor="owner-phone">Phone number</label>
            <input
              id="owner-phone"
              className={`input${errors.phone ? ' input-error' : ''}`}
              inputMode="tel"
              placeholder="Restaurant contact number"
              maxLength={20}
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
            />
            {errors.phone && <p className="field-error">{errors.phone}</p>}
          </div>

          <div className="field field-full">
            <label htmlFor="owner-address">
              Street address <span className="required">*</span>
            </label>
            <input
              id="owner-address"
              className={`input${errors.address ? ' input-error' : ''}`}
              placeholder="Shop number, building, street, area"
              maxLength={255}
              value={form.address}
              onChange={(event) => update('address', event.target.value)}
            />
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>

          <div className="field">
            <label htmlFor="owner-city">City</label>
            <input
              id="owner-city"
              className={`input${errors.city ? ' input-error' : ''}`}
              placeholder="e.g. Hyderabad"
              maxLength={100}
              value={form.city}
              onChange={(event) => update('city', event.target.value)}
            />
            {errors.city && <p className="field-error">{errors.city}</p>}
          </div>

          <div className="field">
            <label htmlFor="owner-fee">
              Delivery fee (₹) <span className="required">*</span>
            </label>
            <input
              id="owner-fee"
              type="number"
              min="0"
              max="500"
              step="1"
              className={`input${errors.deliveryFee ? ' input-error' : ''}`}
              value={form.deliveryFee}
              onChange={(event) => update('deliveryFee', event.target.value)}
            />
            {errors.deliveryFee ? (
              <p className="field-error">{errors.deliveryFee}</p>
            ) : (
              <p className="field-hint">Added to every order from your restaurant.</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="owner-time">
              Average delivery time (minutes) <span className="required">*</span>
            </label>
            <input
              id="owner-time"
              type="number"
              min="5"
              max="240"
              step="1"
              className={`input${errors.deliveryTimeMinutes ? ' input-error' : ''}`}
              value={form.deliveryTimeMinutes}
              onChange={(event) => update('deliveryTimeMinutes', event.target.value)}
            />
            {errors.deliveryTimeMinutes ? (
              <p className="field-error">{errors.deliveryTimeMinutes}</p>
            ) : (
              <p className="field-hint">Shown on your restaurant card as an estimate.</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="owner-image">Cover image URL</label>
            <input
              id="owner-image"
              type="url"
              className={`input${errors.imageUrl ? ' input-error' : ''}`}
              placeholder="https://…"
              maxLength={500}
              value={form.imageUrl}
              onChange={(event) => update('imageUrl', event.target.value)}
            />
            {errors.imageUrl && <p className="field-error">{errors.imageUrl}</p>}
          </div>

          <div className="field field-full">
            <label htmlFor="owner-description">About your restaurant</label>
            <textarea
              id="owner-description"
              rows={4}
              maxLength={1000}
              className={`input${errors.description ? ' input-error' : ''}`}
              placeholder="Tell customers what makes your kitchen special…"
              value={form.description}
              onChange={(event) => update('description', event.target.value)}
            />
            {errors.description ? (
              <p className="field-error">{errors.description}</p>
            ) : (
              <p className="field-hint">{form.description.length}/1000 characters</p>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function OwnerProfile() {
  const profileState = useFetch(() => ownerApi.getProfile(), []);
  const categoriesState = useFetch(() => catalogApi.restaurantCategories(), []);
  const profile = profileState.data;
  const statusMeta = profile ? restaurantStatusMeta(profile.status) : { tone: 'gray', label: '' };

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Storefront details</span>
          <h2 className="dash-page-title">Restaurant Profile</h2>
          <p className="page-subtitle">
            This is what customers see when they browse your restaurant on FoodFlow.
          </p>
        </div>
        <div className="page-head-actions">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={profileState.reload}
            disabled={profileState.loading}
          >
            {profileState.loading ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>
      </div>

      {profileState.loading && !profile ? (
        <PageLoader label="Loading restaurant profile…" />
      ) : profileState.error ? (
        <ErrorState
          title="Couldn't load your restaurant profile"
          message={profileState.error}
          onRetry={profileState.reload}
        />
      ) : profile ? (
        <div className="profile-layout owner-profile-layout">
          <aside className="card owner-profile-preview">
            <SmartImage src={profile.imageUrl} alt={profile.name} className="owner-profile-cover" />
            <div className="owner-profile-preview-body">
              <div className="snapshot-top">
                <h3>{profile.name}</h3>
                <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
              </div>
              <p className="muted-text">
                {profile.cuisine || 'Multi-cuisine'}
                {profile.category ? ` · ${profile.category}` : ''}
              </p>
              {profile.description && <p className="owner-profile-desc">{profile.description}</p>}
              <p className="snapshot-address">
                📍 {profile.address}
                {profile.city ? `, ${profile.city}` : ''}
              </p>
              {profile.phone && <p className="muted-text">📞 {profile.phone}</p>}
              <div className="restaurant-meta">
                <span className="meta-pill">⏱ {profile.deliveryTimeMinutes} min</span>
                <span className="meta-pill">🛵 {formatCurrency(profile.deliveryFee)} delivery</span>
                <span className="meta-pill">
                  ★ {profile.avgRating != null ? Number(profile.avgRating).toFixed(1) : 'New'}
                </span>
              </div>

              {profile.status === 'PENDING' && (
                <div className="alert alert-warning">
                  Awaiting admin approval — customers can&apos;t see your restaurant yet.
                </div>
              )}
              {profile.status === 'APPROVED' && (
                <div className="alert alert-success">Your restaurant is live on FoodFlow.</div>
              )}
              {profile.status === 'SUSPENDED' && (
                <div className="alert alert-gray">
                  Your restaurant is suspended and hidden from customers. Contact
                  support@foodflow.com to resolve this.
                </div>
              )}
              {profile.status === 'REJECTED' && (
                <div className="alert alert-danger">
                  Registration rejected: {profile.rejectionReason || 'No reason provided.'} Contact
                  support@foodflow.com if you think this is a mistake.
                </div>
              )}
            </div>
          </aside>

          <OwnerProfileForm
            key={profile.id}
            initial={profile}
            categories={categoriesState.data || []}
            onSaved={profileState.reload}
          />
        </div>
      ) : null}
    </div>
  );
}
