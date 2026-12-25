import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SmartImage from '../components/SmartImage';
import FoodCard from '../components/FoodCard';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageLoader from '../components/PageLoader';
import { useFetch } from '../hooks/useFetch';
import { useFavorites } from '../hooks/useFavorites';
import { useCart } from '../context/CartContext';
import { catalogApi } from '../services/api';
import { categoryEmoji, formatCurrency } from '../utils/format';

export default function RestaurantDetails() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => catalogApi.restaurant(id), [id]);
  const { ids: favoriteIds, toggle: toggleFavorite } = useFavorites();
  const { cart, itemCount } = useCart();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const restaurant = data?.restaurant || null;
  const menu = useMemo(() => data?.menu || [], [data]);
  const menuCategories = data?.menuCategories || [];

  const filteredMenu = useMemo(() => {
    const query = search.trim().toLowerCase();
    return menu.filter((item) => {
      const matchesCategory = category === 'All' || item.category === category;
      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        (item.description || '').toLowerCase().includes(query) ||
        (item.category || '').toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [menu, search, category]);

  if (loading && !data) {
    return (
      <div className="container section">
        <PageLoader label="Loading restaurant menu…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container section">
        <ErrorState
          title="We couldn't load this restaurant"
          message={error}
          onRetry={reload}
        />
        <div className="center-actions">
          <Link to="/restaurants" className="btn btn-outline">
            ← Back to all restaurants
          </Link>
        </div>
      </div>
    );
  }

  if (!restaurant) return null;

  const resetMenuFilters = () => {
    setSearch('');
    setCategory('All');
  };

  return (
    <>
      <section className="restaurant-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/restaurants">Restaurants</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{restaurant.name}</span>
          </nav>

          <div className="restaurant-hero-card card">
            <div className="restaurant-hero-media">
              <SmartImage
                src={restaurant.imageUrl}
                alt={restaurant.name}
                className="restaurant-hero-img"
              />
            </div>
            <div className="restaurant-hero-info">
              <div className="restaurant-badges">
                <span className="badge badge-orange">{restaurant.category || 'Restaurant'}</span>
                <span className="badge badge-green">Open for orders</span>
              </div>
              <h1>{restaurant.name}</h1>
              <p className="restaurant-hero-cuisine">
                {restaurant.cuisine || 'Multi-cuisine'}
                {restaurant.city ? ` · ${restaurant.city}` : ''}
              </p>
              {restaurant.description && (
                <p className="restaurant-hero-desc">{restaurant.description}</p>
              )}

              <div className="restaurant-facts">
                <div className="fact">
                  <span className="fact-icon" aria-hidden="true">
                    ★
                  </span>
                  <div>
                    <strong>
                      {restaurant.avgRating != null ? Number(restaurant.avgRating).toFixed(1) : '—'}
                    </strong>
                    <span>Rating</span>
                  </div>
                </div>
                <div className="fact">
                  <span className="fact-icon" aria-hidden="true">
                    ⏱
                  </span>
                  <div>
                    <strong>{restaurant.deliveryTimeMinutes} min</strong>
                    <span>Delivery time</span>
                  </div>
                </div>
                <div className="fact">
                  <span className="fact-icon" aria-hidden="true">
                    🛵
                  </span>
                  <div>
                    <strong>{formatCurrency(restaurant.deliveryFee)}</strong>
                    <span>Delivery fee</span>
                  </div>
                </div>
              </div>

              <p className="restaurant-address">
                <span aria-hidden="true">📍</span> {restaurant.address}
                {restaurant.city ? `, ${restaurant.city}` : ''}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container menu-layout">
          <div className="menu-main">
            <div className="section-head">
              <div>
                <span className="section-eyebrow">Full menu</span>
                <h2 className="section-title">What&apos;s cooking at {restaurant.name}?</h2>
              </div>
            </div>

            <div className="menu-toolbar">
              <div className="search-field">
                <span aria-hidden="true">🔍</span>
                <label htmlFor="menu-search" className="sr-only">
                  Search this menu
                </label>
                <input
                  id="menu-search"
                  type="search"
                  placeholder="Search dishes on this menu…"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => setSearch('')}
                    aria-label="Clear menu search"
                  >
                    ×
                  </button>
                )}
              </div>
              {menuCategories.length > 0 && (
                <div className="chip-row" role="group" aria-label="Filter menu by category">
                  {['All', ...menuCategories].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`chip${category === cat ? ' active' : ''}`}
                      onClick={() => setCategory(cat)}
                    >
                      {cat === 'All' ? 'All' : `${categoryEmoji(cat)} ${cat}`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {menu.length === 0 ? (
              <EmptyState
                icon="👨‍🍳"
                title="This kitchen is still writing its menu"
                message="No dishes have been added yet. Please check back soon."
              />
            ) : filteredMenu.length === 0 ? (
              <EmptyState
                icon="🔍"
                title="No dishes match your search"
                message="Try another dish name or pick a different category."
                action={
                  <button type="button" className="btn btn-outline" onClick={resetMenuFilters}>
                    Reset menu filters
                  </button>
                }
              />
            ) : (
              <div className="food-grid">
                {filteredMenu.map((food) => (
                  <FoodCard
                    key={food.id}
                    food={food}
                    favorite={favoriteIds.includes(food.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            )}
          </div>

          <aside className="menu-aside">
            <div className="card card-pad menu-info-card">
              <h3 className="h3">Good to know</h3>
              <ul className="info-list">
                <li>
                  <span aria-hidden="true">🧾</span>
                  <div>
                    <strong>Taxes</strong>
                    <span>5% tax is calculated at checkout.</span>
                  </div>
                </li>
                <li>
                  <span aria-hidden="true">🛒</span>
                  <div>
                    <strong>One restaurant per order</strong>
                    <span>Everything in your cart comes from a single kitchen.</span>
                  </div>
                </li>
                <li>
                  <span aria-hidden="true">📞</span>
                  <div>
                    <strong>Need help?</strong>
                    <span>{restaurant.phone || 'Reach us via support@foodflow.com'}</span>
                  </div>
                </li>
              </ul>
            </div>

            <div className="card card-pad menu-info-card">
              <h3 className="h3">Pickup address</h3>
              <p className="muted-text">
                {restaurant.address}
                {restaurant.city ? `, ${restaurant.city}` : ''}
              </p>
              {restaurant.phone && <p className="muted-text">📞 {restaurant.phone}</p>}
            </div>
          </aside>
        </div>
      </section>

      {itemCount > 0 && cart && (
        <div className="floating-cart-wrap">
          <div className="floating-cart">
            <div className="floating-cart-info">
              <span className="floating-cart-count">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
              <strong>{formatCurrency(cart.total)}</strong>
              <span className="floating-cart-rest">from {cart.restaurantName}</span>
            </div>
            <Link to="/cart" className="btn btn-primary">
              View Cart →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
