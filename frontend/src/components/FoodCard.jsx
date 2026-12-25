import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SmartImage from './SmartImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatCurrency } from '../utils/format';

export default function FoodCard({ food, favorite = false, onToggleFavorite }) {
  const { user } = useAuth();
  const { cart, addItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [adding, setAdding] = useState(false);
  const [togglingFav, setTogglingFav] = useState(false);

  const isCustomer = Boolean(user) && user.role === 'CUSTOMER';
  const inCartQty = cart?.items.find((item) => item.foodItemId === food.id)?.quantity ?? 0;

  async function handleAdd() {
    if (!user) {
      toast.info('Please log in to start adding items to your cart.');
      navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    if (!isCustomer) {
      toast.info('Only customer accounts can add items to a cart and place orders.');
      return;
    }
    setAdding(true);
    try {
      await addItem(food.id, 1);
      toast.success(`${food.name} added to cart`);
    } catch (err) {
      toast.error(err.message || 'Could not add this item to your cart.');
    } finally {
      setAdding(false);
    }
  }

  async function handleFavorite() {
    if (!onToggleFavorite || togglingFav) return;
    setTogglingFav(true);
    try {
      await onToggleFavorite(food.id);
    } finally {
      setTogglingFav(false);
    }
  }

  return (
    <article className={`food-card${food.available ? '' : ' food-card-unavailable'}`}>
      <div className="food-card-media">
        <SmartImage src={food.imageUrl} alt={food.name} className="food-card-img" />
        {food.category && <span className="food-card-category">{food.category}</span>}
        {onToggleFavorite && isCustomer && (
          <button
            type="button"
            className={`fav-btn${favorite ? ' active' : ''}`}
            onClick={handleFavorite}
            disabled={togglingFav}
            aria-label={favorite ? `Remove ${food.name} from favorites` : `Add ${food.name} to favorites`}
            aria-pressed={favorite}
          >
            {favorite ? '♥' : '♡'}
          </button>
        )}
        {!food.available && <span className="unavailable-flag">Currently unavailable</span>}
      </div>
      <div className="food-card-body">
        <h3 className="food-card-title">{food.name}</h3>
        {food.restaurantName && <p className="food-card-restaurant">{food.restaurantName}</p>}
        {food.description && <p className="food-card-desc">{food.description}</p>}
        <div className="food-card-footer">
          <div className="food-card-price">
            <strong>{formatCurrency(food.price)}</strong>
            {inCartQty > 0 && <span className="in-cart-note">{inCartQty} in cart</span>}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleAdd}
            disabled={adding || !food.available}
          >
            {adding ? 'Adding…' : food.available ? 'Add to Cart' : 'Unavailable'}
          </button>
        </div>
      </div>
    </article>
  );
}
