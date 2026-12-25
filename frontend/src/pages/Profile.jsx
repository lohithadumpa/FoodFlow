import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageLoader from '../components/PageLoader';
import ErrorState from '../components/ErrorState';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFetch } from '../hooks/useFetch';
import { addressApi, userApi } from '../services/api';
import { formatDate, initials, roleLabel } from '../utils/format';

const PHONE_RE = /^[0-9+\-\s]{10,15}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AddressFormModal({ address, onClose, onSaved }) {
  const isEdit = Boolean(address?.id);
  const [form, setForm] = useState({
    label: address?.label || 'Home',
    address: address?.address || '',
    city: address?.city || '',
    pincode: address?.pincode || '',
    phone: address?.phone || '',
    isDefault: address?.isDefault ?? false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errs = {};
    if (!form.address.trim()) errs.address = 'Address is required.';
    if (!form.city.trim()) errs.city = 'City is required.';
    if (form.pincode.trim() && !/^[0-9]{6}$/.test(form.pincode.trim())) {
      errs.pincode = 'Enter a valid 6-digit pincode.';
    }
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) {
      errs.phone = 'Enter a valid phone number (10–15 digits).';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    setErrors({});
    setFormError('');
    try {
      const payload = {
        label: form.label.trim() || 'Home',
        address: form.address.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        phone: form.phone.trim(),
        isDefault: form.isDefault,
      };
      const saved = isEdit
        ? await addressApi.update(address.id, payload)
        : await addressApi.create(payload);
      onSaved(saved, isEdit);
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      else setFormError(err.message || 'Could not save this address.');
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEdit ? 'Edit address' : 'Add a new address'}
      subtitle={isEdit ? 'Update the details for this delivery location.' : 'Save a delivery location for faster checkout.'}
      onClose={saving ? () => {} : onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="address-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add address'}
          </button>
        </>
      }
    >
      <form id="address-form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-danger" role="alert">
            {formError}
          </div>
        )}
        <div className="form-grid">
          <div className="field">
            <label htmlFor="address-form-label">Label</label>
            <input
              id="address-form-label"
              className="input"
              placeholder="Home, Work, Other"
              maxLength={40}
              value={form.label}
              onChange={(event) => update('label', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="address-form-city">
              City <span className="required">*</span>
            </label>
            <input
              id="address-form-city"
              className={`input${errors.city ? ' input-error' : ''}`}
              placeholder="e.g. Hyderabad"
              value={form.city}
              onChange={(event) => update('city', event.target.value)}
            />
            {errors.city && <p className="field-error">{errors.city}</p>}
          </div>
          <div className="field field-full">
            <label htmlFor="address-form-line">
              Full address <span className="required">*</span>
            </label>
            <textarea
              id="address-form-line"
              rows={2}
              className={`input${errors.address ? ' input-error' : ''}`}
              placeholder="Flat / house number, building, street, area"
              value={form.address}
              onChange={(event) => update('address', event.target.value)}
            />
            {errors.address && <p className="field-error">{errors.address}</p>}
          </div>
          <div className="field">
            <label htmlFor="address-form-pincode">Pincode</label>
            <input
              id="address-form-pincode"
              className={`input${errors.pincode ? ' input-error' : ''}`}
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit pincode"
              value={form.pincode}
              onChange={(event) => update('pincode', event.target.value)}
            />
            {errors.pincode && <p className="field-error">{errors.pincode}</p>}
          </div>
          <div className="field">
            <label htmlFor="address-form-phone">Phone at this address</label>
            <input
              id="address-form-phone"
              className={`input${errors.phone ? ' input-error' : ''}`}
              inputMode="tel"
              placeholder="Contact number for delivery"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
            />
            {errors.phone && <p className="field-error">{errors.phone}</p>}
          </div>
          <label className="checkbox-field field-full">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(event) => update('isDefault', event.target.checked)}
            />
            <span>Make this my default delivery address</span>
          </label>
        </div>
      </form>
    </Modal>
  );
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => addressApi.list(), []);
  const addresses = data || [];

  const [profile, setProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [addressModal, setAddressModal] = useState(null);
  const [deletingAddress, setDeletingAddress] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  if (!user) return null;

  function updateProfileField(key, value) {
    setProfile((prev) => ({ ...prev, [key]: value }));
    if (profileErrors[key]) {
      setProfileErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  async function handleProfileSubmit(event) {
    event.preventDefault();
    const errs = {};
    if (profile.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    if (!EMAIL_RE.test(profile.email.trim())) errs.email = 'Enter a valid email address.';
    if (profile.phone.trim() && !PHONE_RE.test(profile.phone.trim())) {
      errs.phone = 'Enter a valid phone number (10–15 digits).';
    }
    if (Object.keys(errs).length > 0) {
      setProfileErrors(errs);
      return;
    }
    setSavingProfile(true);
    setProfileErrors({});
    try {
      const updated = await userApi.updateProfile({
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
      });
      updateUser(updated);
      setProfile({ name: updated.name, email: updated.email, phone: updated.phone || '' });
      toast.success('Profile updated successfully.');
    } catch (err) {
      if (err.fieldErrors) setProfileErrors(err.fieldErrors);
      toast.error(err.message || 'Could not update your profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  function handleAddressSaved(_saved, isEdit) {
    setAddressModal(null);
    toast.success(isEdit ? 'Address updated successfully.' : 'Address added successfully.');
    reload();
  }

  async function handleDeleteAddress() {
    if (!deletingAddress) return;
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await addressApi.remove(deletingAddress.id);
      toast.success('Address deleted.');
      setDeletingAddress(null);
      reload();
    } catch (err) {
      setDeleteError(err.message || 'Could not delete this address.');
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section className="section section-tight">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="section-eyebrow">Account</span>
            <h1>My Profile</h1>
            <p className="page-subtitle">Manage your personal details and saved delivery addresses.</p>
          </div>
          <Link to="/restaurants" className="btn btn-primary">
            Order food
          </Link>
        </div>

        <div className="profile-layout">
          <aside className="card card-pad profile-summary">
            <div className="avatar avatar-xl">{initials(user.name)}</div>
            <h2>{user.name}</h2>
            <p className="profile-email">{user.email}</p>
            <div className="profile-badges">
              <span className="badge badge-orange">{roleLabel(user.role)}</span>
              {user.active && <span className="badge badge-green">Active</span>}
            </div>
            <dl className="detail-list profile-details">
              <div>
                <dt>Member since</dt>
                <dd>{formatDate(user.createdAt)}</dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>{user.phone || 'Not added'}</dd>
              </div>
            </dl>
            <div className="profile-links">
              <Link to="/my-orders">🧾 My Orders</Link>
              <Link to="/favorites">🧡 My Favorites</Link>
              <Link to="/cart">🛒 My Cart</Link>
            </div>
          </aside>

          <div className="profile-main">
            <section className="card card-pad">
              <div className="section-head section-head-sm">
                <div>
                  <h2 className="h3">Personal information</h2>
                  <p className="muted-text">Your email address is used to log in to FoodFlow.</p>
                </div>
              </div>
              <form onSubmit={handleProfileSubmit} noValidate>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="profile-name">
                      Full name <span className="required">*</span>
                    </label>
                    <input
                      id="profile-name"
                      className={`input${profileErrors.name ? ' input-error' : ''}`}
                      value={profile.name}
                      maxLength={120}
                      autoComplete="name"
                      onChange={(event) => updateProfileField('name', event.target.value)}
                    />
                    {profileErrors.name && <p className="field-error">{profileErrors.name}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="profile-email">
                      Email address <span className="required">*</span>
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      className={`input${profileErrors.email ? ' input-error' : ''}`}
                      value={profile.email}
                      autoComplete="email"
                      onChange={(event) => updateProfileField('email', event.target.value)}
                    />
                    {profileErrors.email && <p className="field-error">{profileErrors.email}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="profile-phone">Phone number</label>
                    <input
                      id="profile-phone"
                      className={`input${profileErrors.phone ? ' input-error' : ''}`}
                      inputMode="tel"
                      placeholder="10-digit mobile number"
                      autoComplete="tel"
                      value={profile.phone}
                      onChange={(event) => updateProfileField('phone', event.target.value)}
                    />
                    {profileErrors.phone && <p className="field-error">{profileErrors.phone}</p>}
                  </div>
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                    {savingProfile ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </form>
            </section>

            <section className="card card-pad">
              <div className="section-head section-head-sm">
                <div>
                  <h2 className="h3">Saved delivery addresses</h2>
                  <p className="muted-text">
                    Your default address is preselected at checkout. Add or edit as many as you like.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setAddressModal({ address: null })}
                >
                  + Add address
                </button>
              </div>

              {loading && !data ? (
                <PageLoader label="Loading your addresses…" compact />
              ) : error ? (
                <ErrorState title="Couldn't load addresses" message={error} onRetry={reload} />
              ) : addresses.length === 0 ? (
                <div className="inline-empty">
                  <span aria-hidden="true">📍</span>
                  <div>
                    <strong>No saved addresses yet</strong>
                    <p>
                      Add one here, or enter a new address at checkout — we&apos;ll save it to your
                      profile automatically.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="address-grid">
                  {addresses.map((addr) => (
                    <article
                      key={addr.id}
                      className={`address-card${addr.isDefault ? ' address-card-default' : ''}`}
                    >
                      <div className="address-card-top">
                        <strong>{addr.label || 'Address'}</strong>
                        {addr.isDefault && <span className="badge badge-green">Default</span>}
                      </div>
                      <p>
                        {addr.address}
                        {addr.city ? `, ${addr.city}` : ''}
                        {addr.pincode ? ` – ${addr.pincode}` : ''}
                      </p>
                      {addr.phone && <p className="address-card-phone">📞 {addr.phone}</p>}
                      <div className="address-card-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setAddressModal({ address: addr })}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => {
                            setDeleteError('');
                            setDeletingAddress(addr);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {addressModal && (
        <AddressFormModal
          key={addressModal.address?.id || 'new'}
          address={addressModal.address}
          onClose={() => setAddressModal(null)}
          onSaved={handleAddressSaved}
        />
      )}

      {deletingAddress && (
        <ConfirmDialog
          title="Delete this address?"
          message={`“${deletingAddress.label || 'Address'}” — ${deletingAddress.address} will be removed from your saved addresses.`}
          confirmLabel="Delete address"
          tone="danger"
          busy={deleteBusy}
          onConfirm={handleDeleteAddress}
          onCancel={() => setDeletingAddress(null)}
        >
          {deleteError && <p className="field-error">{deleteError}</p>}
        </ConfirmDialog>
      )}
    </section>
  );
}
