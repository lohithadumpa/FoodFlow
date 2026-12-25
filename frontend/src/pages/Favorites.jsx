import { useState } from 'react';
import { Link } from 'react-router-dom';
import FoodCard from '../components/FoodCard';
import PageLoader from '../components/PageLoader';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { useFetch } from '../hooks/useFetch';
import { useToast } from '../context/ToastContext';
import { favoriteApi } from '../services/api';

export default function Favorites() {
  const { data, loading, error, reload } = useFetch(() => favoriteApi.list(), []);
  const toast = useToast();
  const [removingId, setRemovingId] = useState(null);

  const favorites = data || [];

  async function handleRemove(foodId) {
    setRemovingId(foodId);
    try {
      await favoriteApi.remove(foodId);
      toast.success('Removed from favorites');
      reload();
    } catch (err) {
      toast.error(err.message || 'Could not update favorites.');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="section section-tight">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="section-eyebrow">Saved for later</span>
            <h1>My Favorites</h1>
            <p className="page-subtitle">
              Dishes you&apos;ve hearted. Tap the heart on any dish to remove it from this list.
            </p>
          </div>
          <Link to="/restaurants" className="btn btn-outline">
            Explore more dishes
          </Link>
        </div>

        {loading && !data ? (
          <PageLoader label="Loading your favorites…" />
        ) : error ? (
          <ErrorState title="We couldn't load your favorites" message={error} onRetry={reload} />
        ) : favorites.length === 0 ? (
          <EmptyState
            icon="🧡"
            title="No favorites yet"
            message="Tap the heart on any dish while browsing to save it here for your next craving."
            action={
              <Link to="/restaurants" className="btn btn-primary">
                Find something delicious
              </Link>
            }
          />
        ) : (
          <div className="food-grid">
            {favorites.map((food) => (
              <FoodCard
                key={food.id}
                food={food}
                favorite
                onToggleFavorite={removingId === food.id ? undefined : handleRemove}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
