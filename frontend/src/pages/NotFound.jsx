import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { roleHome } from '../utils/format';

export default function NotFound() {
  const { user } = useAuth();

  return (
    <section className="not-found">
      <div className="container not-found-inner">
        <div className="not-found-code" aria-hidden="true">
          404
        </div>
        <span className="eyebrow">Page not found</span>
        <h1>Looks like this page went out for delivery.</h1>
        <p>
          The page you&apos;re looking for doesn&apos;t exist, was moved, or the link might be broken.
          Let&apos;s get you back to something delicious.
        </p>
        <div className="not-found-actions">
          <Link to="/" className="btn btn-primary btn-lg">
            Back to Home
          </Link>
          <Link to="/restaurants" className="btn btn-outline btn-lg">
            Browse Restaurants
          </Link>
          {user && user.role !== 'CUSTOMER' && (
            <Link to={roleHome(user.role)} className="btn btn-ghost btn-lg">
              Go to my dashboard
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
