import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { roleHome } from '../../utils/format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{10,15}$/;

const ROLES = [
  {
    value: 'CUSTOMER',
    icon: '🍔',
    title: 'Customer',
    text: 'Order food from local kitchens and track it live.',
  },
  {
    value: 'RESTAURANT_OWNER',
    icon: '👨‍🍳',
    title: 'Restaurant Owner',
    text: 'List your restaurant, manage your menu and orders.',
  },
  {
    value: 'DELIVERY_PARTNER',
    icon: '🛵',
    title: 'Delivery Partner',
    text: 'Accept nearby deliveries and update their status.',
  },
];

const ALLOWED_ROLES = ROLES.map((role) => role.value);

const ROLE_NOTES = {
  CUSTOMER: 'Your account is ready to use right away — start browsing restaurants as soon as you log in.',
  RESTAURANT_OWNER:
    'After signing up, your restaurant is reviewed by our admin team before it appears to customers. You can set up your menu from your dashboard while you wait.',
  DELIVERY_PARTNER:
    'Your delivery partner account is active immediately. Log in and head to your dashboard to see orders ready for pickup.',
};

function initialForm() {
  return {
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    restaurantName: '',
    cuisine: '',
    address: '',
    city: '',
    deliveryFee: '30',
    deliveryTimeMinutes: '30',
    imageUrl: '',
  };
}

export default function Register() {
  const { user, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const requestedRole = searchParams.get('role');
  const initialRole = ALLOWED_ROLES.includes(requestedRole) ? requestedRole : 'CUSTOMER';

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  const isOwner = role === 'RESTAURANT_OWNER';

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError('');
  }

  function chooseRole(nextRole) {
    setRole(nextRole);
    setErrors({});
    setFormError('');
  }

  function validate() {
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Name must be at least 2 characters.';
    if (!form.email.trim()) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (form.phone.trim() && !PHONE_RE.test(form.phone.trim())) {
      errs.phone = 'Enter a valid phone number (10–15 digits) or leave it blank.';
    }
    if (!form.password) errs.password = 'Password is required.';
    else if (form.password.length < 6) errs.password = 'Password must be at least 6 characters.';
    if (!form.confirmPassword) errs.confirmPassword = 'Please re-enter your password.';
    else if (form.password !== form.confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    if (isOwner) {
      if (form.restaurantName.trim().length < 2) {
        errs.restaurantName = 'Restaurant name is required (at least 2 characters).';
      }
      if (form.deliveryFee !== '' && (Number.isNaN(Number(form.deliveryFee)) || Number(form.deliveryFee) < 0 || Number(form.deliveryFee) > 500)) {
        errs.deliveryFee = 'Delivery fee must be between 0 and 500.';
      }
      if (
        form.deliveryTimeMinutes !== '' &&
        (!Number.isInteger(Number(form.deliveryTimeMinutes)) ||
          Number(form.deliveryTimeMinutes) < 5 ||
          Number(form.deliveryTimeMinutes) > 240)
      ) {
        errs.deliveryTimeMinutes = 'Delivery time must be between 5 and 240 minutes.';
      }
    }
    return errs;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setBusy(true);
    setErrors({});
    setFormError('');

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
      phone: form.phone.trim() || null,
      role,
    };

    if (isOwner) {
      payload.restaurantName = form.restaurantName.trim();
      payload.cuisine = form.cuisine.trim() || null;
      payload.address = form.address.trim() || null;
      payload.city = form.city.trim() || null;
      payload.deliveryFee = form.deliveryFee === '' ? 30 : Number(form.deliveryFee);
      payload.deliveryTimeMinutes =
        form.deliveryTimeMinutes === '' ? 30 : Number(form.deliveryTimeMinutes);
      payload.imageUrl = form.imageUrl.trim() || null;
    }

    try {
      await register(payload);
      toast.success('Account created successfully! Please log in to continue.');
      navigate('/login', { replace: true, state: { email: form.email.trim() } });
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      else setFormError(err.message || 'Registration failed. Please check your details and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-aside">
          <Link to="/" className="brand-link" aria-label="FoodFlow home">
            <Logo light />
          </Link>
          <div className="auth-aside-body">
            <span className="auth-eyebrow">Join FoodFlow</span>
            <h2>One account. Great food, or a great way to earn.</h2>
            <p>
              Create your account as a customer, restaurant owner or delivery partner — it only takes
              a minute.
            </p>
            <ul className="auth-points">
              <li>
                <span aria-hidden="true">🍽️</span> Customers order and track live
              </li>
              <li>
                <span aria-hidden="true">👨‍🍳</span> Restaurants manage menus and orders
              </li>
              <li>
                <span aria-hidden="true">🛵</span> Delivery partners earn per delivery
              </li>
            </ul>
          </div>
          <Link to="/" className="auth-back-link">
            ← Back to storefront
          </Link>
        </aside>

        <div className="auth-panel auth-panel-wide">
          <div className="auth-panel-head">
            <h1>Create your FoodFlow account</h1>
            <p>
              Already have an account? <Link to="/login">Log in</Link>
            </p>
          </div>

          <div className="role-cards" role="radiogroup" aria-label="Account type">
            {ROLES.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={role === option.value}
                className={`role-card${role === option.value ? ' selected' : ''}`}
                onClick={() => chooseRole(option.value)}
              >
                <span className="role-card-icon" aria-hidden="true">
                  {option.icon}
                </span>
                <strong>{option.title}</strong>
                <span>{option.text}</span>
              </button>
            ))}
          </div>

          <div className="role-note">
            <span aria-hidden="true">ℹ️</span> {ROLE_NOTES[role]}
          </div>

          {formError && (
            <div className="alert alert-danger" role="alert">
              {formError}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="register-name">
                  {isOwner ? 'Owner full name' : 'Full name'} <span className="required">*</span>
                </label>
                <input
                  id="register-name"
                  className={`input${errors.name ? ' input-error' : ''}`}
                  placeholder="e.g. Aarav Sharma"
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => updateField('name', event.target.value)}
                />
                {errors.name && <p className="field-error">{errors.name}</p>}
              </div>

              <div className="field">
                <label htmlFor="register-email">
                  Email address <span className="required">*</span>
                </label>
                <input
                  id="register-email"
                  type="email"
                  className={`input${errors.email ? ' input-error' : ''}`}
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => updateField('email', event.target.value)}
                />
                {errors.email && <p className="field-error">{errors.email}</p>}
              </div>

              <div className="field">
                <label htmlFor="register-phone">Phone number</label>
                <input
                  id="register-phone"
                  className={`input${errors.phone ? ' input-error' : ''}`}
                  inputMode="tel"
                  placeholder="10-digit mobile number"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => updateField('phone', event.target.value)}
                />
                {errors.phone && <p className="field-error">{errors.phone}</p>}
              </div>

              <div className="field">
                <label htmlFor="register-password">
                  Password <span className="required">*</span>
                </label>
                <div className="password-wrap">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`input${errors.password ? ' input-error' : ''}`}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(event) => updateField('password', event.target.value)}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {errors.password ? (
                  <p className="field-error">{errors.password}</p>
                ) : (
                  <p className="field-hint">Use 6 or more characters.</p>
                )}
              </div>

              <div className="field">
                <label htmlFor="register-confirm">
                  Confirm password <span className="required">*</span>
                </label>
                <input
                  id="register-confirm"
                  type={showPassword ? 'text' : 'password'}
                  className={`input${errors.confirmPassword ? ' input-error' : ''}`}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(event) => updateField('confirmPassword', event.target.value)}
                />
                {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
              </div>
            </div>

            {isOwner && (
              <div className="owner-fields">
                <div className="owner-fields-head">
                  <h3>Restaurant details</h3>
                  <p>Tell customers about your kitchen. You can edit everything later.</p>
                </div>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="register-restaurant">
                      Restaurant name <span className="required">*</span>
                    </label>
                    <input
                      id="register-restaurant"
                      className={`input${errors.restaurantName ? ' input-error' : ''}`}
                      placeholder="e.g. Spice Route Kitchen"
                      value={form.restaurantName}
                      onChange={(event) => updateField('restaurantName', event.target.value)}
                    />
                    {errors.restaurantName && <p className="field-error">{errors.restaurantName}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="register-cuisine">Cuisine</label>
                    <input
                      id="register-cuisine"
                      className={`input${errors.cuisine ? ' input-error' : ''}`}
                      placeholder="e.g. North Indian • Biryani"
                      value={form.cuisine}
                      onChange={(event) => updateField('cuisine', event.target.value)}
                    />
                    {errors.cuisine && <p className="field-error">{errors.cuisine}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="register-city">City</label>
                    <input
                      id="register-city"
                      className={`input${errors.city ? ' input-error' : ''}`}
                      placeholder="e.g. Hyderabad"
                      value={form.city}
                      onChange={(event) => updateField('city', event.target.value)}
                    />
                    {errors.city && <p className="field-error">{errors.city}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="register-address">Restaurant address</label>
                    <input
                      id="register-address"
                      className={`input${errors.address ? ' input-error' : ''}`}
                      placeholder="Street, area"
                      value={form.address}
                      onChange={(event) => updateField('address', event.target.value)}
                    />
                    {errors.address && <p className="field-error">{errors.address}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="register-fee">Delivery fee (₹)</label>
                    <input
                      id="register-fee"
                      type="number"
                      min="0"
                      max="500"
                      step="1"
                      className={`input${errors.deliveryFee ? ' input-error' : ''}`}
                      value={form.deliveryFee}
                      onChange={(event) => updateField('deliveryFee', event.target.value)}
                    />
                    {errors.deliveryFee && <p className="field-error">{errors.deliveryFee}</p>}
                  </div>
                  <div className="field">
                    <label htmlFor="register-time">Average delivery time (minutes)</label>
                    <input
                      id="register-time"
                      type="number"
                      min="5"
                      max="240"
                      step="1"
                      className={`input${errors.deliveryTimeMinutes ? ' input-error' : ''}`}
                      value={form.deliveryTimeMinutes}
                      onChange={(event) => updateField('deliveryTimeMinutes', event.target.value)}
                    />
                    {errors.deliveryTimeMinutes && (
                      <p className="field-error">{errors.deliveryTimeMinutes}</p>
                    )}
                  </div>
                  <div className="field field-full">
                    <label htmlFor="register-image">Cover image URL</label>
                    <input
                      id="register-image"
                      type="url"
                      className={`input${errors.imageUrl ? ' input-error' : ''}`}
                      placeholder="https://… (optional)"
                      value={form.imageUrl}
                      onChange={(event) => updateField('imageUrl', event.target.value)}
                    />
                    {errors.imageUrl && <p className="field-error">{errors.imageUrl}</p>}
                  </div>
                </div>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy && <span className="spinner spinner-sm spinner-light" aria-hidden="true" />}
              {busy ? 'Creating your account…' : `Create ${ROLES.find((r) => r.value === role)?.title} account`}
            </button>
            <p className="auth-legal">
              By creating an account you agree to use FoodFlow responsibly. Admin accounts are created
              internally and can&apos;t be registered here.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
