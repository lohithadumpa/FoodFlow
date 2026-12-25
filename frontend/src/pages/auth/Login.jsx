import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../../components/Logo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { roleHome } from '../../utils/format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@foodflow.com', password: 'Customer@123', icon: '🍔' },
  { label: 'Restaurant Owner', email: 'owner@foodflow.com', password: 'Owner@123', icon: '👨‍🍳' },
  { label: 'Delivery Partner', email: 'delivery@foodflow.com', password: 'Delivery@123', icon: '🛵' },
  { label: 'Admin', email: 'admin@foodflow.com', password: 'Admin@123', icon: '🛡️' },
];

export default function Login() {
  const { user, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: location.state?.email || '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
    if (formError) setFormError('');
  }

  function validate() {
    const errs = {};
    if (!form.email.trim()) errs.email = 'Email is required.';
    else if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Enter a valid email address.';
    if (!form.password) errs.password = 'Password is required.';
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
    try {
      const loggedIn = await login({ email: form.email.trim(), password: form.password });
      toast.success(`Welcome back, ${loggedIn.name.split(' ')[0]}!`);
      const from = location.state?.from;
      const safeFrom =
        typeof from === 'string' &&
        from.startsWith('/') &&
        !from.startsWith('/login') &&
        !from.startsWith('/register')
          ? from
          : null;
      navigate(safeFrom || roleHome(loggedIn.role), { replace: true });
    } catch (err) {
      setFormError(err.message || 'Login failed. Please check your credentials and try again.');
      if (err.fieldErrors) setErrors(err.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(account) {
    setForm({ email: account.email, password: account.password });
    setErrors({});
    setFormError('');
  }

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-aside">
          <Link to="/" className="brand-link" aria-label="FoodFlow home">
            <Logo light />
          </Link>
          <div className="auth-aside-body">
            <span className="auth-eyebrow">Welcome back</span>
            <h2>Good food is only a login away.</h2>
            <p>
              Sign in to order from your favourite kitchens, track deliveries in real time and manage
              your FoodFlow account.
            </p>
            <ul className="auth-points">
              <li>
                <span aria-hidden="true">🍽️</span> One saved cart for every device
              </li>
              <li>
                <span aria-hidden="true">🛵</span> Live updates from kitchen to doorstep
              </li>
              <li>
                <span aria-hidden="true">🧡</span> Save favourites and reorder in a tap
              </li>
            </ul>
          </div>
          <Link to="/" className="auth-back-link">
            ← Back to storefront
          </Link>
        </aside>

        <div className="auth-panel">
          <div className="auth-panel-head">
            <h1>Log in to FoodFlow</h1>
            <p>
              New to FoodFlow?{' '}
              <Link to="/register" state={location.state}>
                Create an account
              </Link>
            </p>
          </div>

          {formError && (
            <div className="alert alert-danger" role="alert">
              {formError}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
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
              <label htmlFor="login-password">Password</label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className={`input${errors.password ? ' input-error' : ''}`}
                  placeholder="Enter your password"
                  autoComplete="current-password"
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
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy && <span className="spinner spinner-sm spinner-light" aria-hidden="true" />}
              {busy ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <div className="demo-accounts">
            <div className="demo-accounts-head">
              <h3>Try a demo account</h3>
              <p>Click any account to fill the form automatically.</p>
            </div>
            <div className="demo-grid">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="demo-account"
                  onClick={() => fillDemo(account)}
                >
                  <span className="demo-icon" aria-hidden="true">
                    {account.icon}
                  </span>
                  <span className="demo-info">
                    <strong>{account.label}</strong>
                    <span>{account.email}</span>
                    <span className="demo-pass">{account.password}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
