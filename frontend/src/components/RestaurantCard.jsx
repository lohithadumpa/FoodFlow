import { Link } from 'react-router-dom';
import SmartImage from './SmartImage';
import { formatCurrency } from '../utils/format';

export default function RestaurantCard({ restaurant }) {
  const deliveryFee = Number(restaurant.deliveryFee ?? 0);

  return (
    <Link to={`/restaurants/${restaurant.id}`} className="restaurant-card">
      <div className="restaurant-card-media">
        <SmartImage src={restaurant.imageUrl} alt={restaurant.name} className="restaurant-card-img" />
        {restaurant.category && <span className="restaurant-card-cat">{restaurant.category}</span>}
        {restaurant.avgRating != null && (
          <span className="rating-chip">★ {Number(restaurant.avgRating).toFixed(1)}</span>
        )}
      </div>
      <div className="restaurant-card-body">
        <h3>{restaurant.name}</h3>
        <p className="restaurant-cuisine">
          {restaurant.cuisine || 'Multi-cuisine'}
          {restaurant.city ? ` · ${restaurant.city}` : ''}
        </p>
        <div className="restaurant-meta">
          <span className="meta-pill">⏱ {restaurant.deliveryTimeMinutes} min</span>
          <span className="meta-pill">
            🛵 {deliveryFee === 0 ? 'Free delivery' : `${formatCurrency(deliveryFee)} delivery`}
          </span>
        </div>
      </div>
    </Link>
  );
}
