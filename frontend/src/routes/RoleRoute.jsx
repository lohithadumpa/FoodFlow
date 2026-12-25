import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageLoader from '../components/PageLoader';
import { roleHome, roleLabel } from '../utils/format';

/**
 * Guards a route for a specific role. Unauthenticated visitors are sent to
 * login; authenticated users with the wrong role get a clear "no access" page.
 * (The backend enforces the same rules on every API endpoint.)
 */
export default function RoleRoute({ role, children }) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="route-loading">
        <PageLoader label="Checking your session…" />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (role && user.role !== role) {
    return (
      <div className="container section">
        <div className="state-box error-state">
          <div className="state-icon state-icon-error" aria-hidden="true">
            !
          </div>
          <h3>You don&apos;t have access to this page</h3>
          <p>
            This area is reserved for {roleLabel(role).toLowerCase()} accounts. You are signed in as{' '}
            {roleLabel(user.role).toLowerCase()}.
          </p>
          <div className="state-action">
            <Link className="btn btn-primary" to={roleHome(user.role)}>
              Go to my dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
