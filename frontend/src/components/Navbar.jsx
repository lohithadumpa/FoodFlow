import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { initials, roleHome, roleLabel } from '../utils/format';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const isCustomer = Boolean(user) && user.role === 'CUSTOMER';
  const close = () => setOpen(false);
  const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

  function handleLogout() {
    close();
    logout();
    toast.success('You have been logged out.');
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-link" onClick={close} aria-label="FoodFlow home">
          <Logo />
        </Link>

        <div className="nav-location" title="FoodFlow delivery">
          <span aria-hidden="true">🛵</span>
          <span>
            Fresh food, <strong>delivered fast</strong>
          </span>
        </div>

        <button
          type="button"
          className="nav-toggle"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="primary-navigation"
          aria-label="Toggle navigation menu"
        >
          <span className={`nav-toggle-bars${open ? ' open' : ''}`} aria-hidden="true" />
        </button>

        <div id="primary-navigation" className={`nav-menu${open ? ' open' : ''}`}>
          <nav className="nav-links" aria-label="Primary">
            <NavLink to="/" end className={navClass} onClick={close}>
              Home
            </NavLink>
            <NavLink to="/restaurants" className={navClass} onClick={close}>
              Restaurants
            </NavLink>
            {isCustomer && (
              <NavLink to="/my-orders" className={navClass} onClick={close}>
                My Orders
              </NavLink>
            )}
            {isCustomer && (
              <NavLink to="/favorites" className={navClass} onClick={close}>
                Favorites
              </NavLink>
            )}
            {user && !isCustomer && (
              <Link to={roleHome(user.role)} className="nav-link nav-link-dashboard" onClick={close}>
                Dashboard
              </Link>
            )}
          </nav>

          <div className="nav-actions">
            {isCustomer && (
              <>
                <Link
                  to="/favorites"
                  className="icon-btn nav-fav-mobile"
                  onClick={close}
                  aria-label="Favorites"
                  title="Favorites"
                >
                  <span aria-hidden="true">♥</span>
                </Link>
                <Link to="/cart" className="cart-btn" onClick={close} aria-label={`Cart, ${itemCount} items`}>
                  <span aria-hidden="true">🛒</span>
                  <span className="cart-btn-label">Cart</span>
                  {itemCount > 0 && <span className="count-badge">{itemCount}</span>}
                </Link>
              </>
            )}

            {user ? (
              <div className="nav-account">
                <Link
                  to={isCustomer ? '/profile' : roleHome(user.role)}
                  className="nav-user"
                  onClick={close}
                  title={`${user.name} · ${roleLabel(user.role)}`}
                >
                  <span className="avatar avatar-sm">{initials(user.name)}</span>
                  <span className="nav-user-name">{user.name.split(' ')[0]}</span>
                </Link>
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            ) : (
              <div className="nav-auth">
                <Link
                  to="/login"
                  state={{ from: `${location.pathname}${location.search}` }}
                  className="btn btn-ghost btn-sm"
                  onClick={close}
                >
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" onClick={close}>
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
