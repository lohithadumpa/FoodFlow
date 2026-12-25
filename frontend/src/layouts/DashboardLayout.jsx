import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { initials, roleLabel } from '../utils/format';

/**
 * Shared shell for the owner, delivery partner and admin dashboards.
 */
export default function DashboardLayout({ roleLabelText, nav }) {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const current = [...nav]
    .sort((a, b) => b.to.length - a.to.length)
    .find((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`));
  const title = current?.label || 'Dashboard';

  function handleLogout() {
    logout();
    toast.success('You have been logged out.');
    navigate('/');
  }

  return (
    <div className="dash-shell">
      <aside className={`dash-sidebar${open ? ' open' : ''}`} aria-label={`${roleLabelText} navigation`}>
        <div className="dash-brand">
          <Link to="/" className="brand-link" onClick={() => setOpen(false)} aria-label="FoodFlow home">
            <Logo light />
          </Link>
          <span className="dash-role-pill">{roleLabelText}</span>
        </div>

        <nav className="dash-nav" aria-label="Dashboard sections">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `dash-link${isActive ? ' active' : ''}`}
            >
              <span className="dash-link-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="dash-sidebar-footer">
          {user && (
            <div className="dash-user">
              <span className="avatar avatar-sm">{initials(user.name)}</span>
              <div className="dash-user-info">
                <strong>{user.name}</strong>
                <span>{roleLabel(user.role)}</span>
              </div>
            </div>
          )}
          <button type="button" className="btn btn-sidebar-logout" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          className="dash-overlay"
          aria-label="Close navigation menu"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="dash-main">
        <header className="dash-topbar">
          <button
            type="button"
            className="dash-menu-btn"
            onClick={() => setOpen(true)}
            aria-label="Open navigation menu"
          >
            <span aria-hidden="true">☰</span>
          </button>
          <h1 className="dash-topbar-title">{title}</h1>
          <div className="dash-topbar-actions">
            <Link to="/" className="btn btn-outline btn-sm dash-storefront-link">
              View storefront
            </Link>
            <span className="avatar avatar-sm dash-topbar-avatar">{user ? initials(user.name) : '?'}</span>
          </div>
        </header>
        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
