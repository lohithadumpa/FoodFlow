import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import heroImage from '../assets/hero.png';
import FoodCard from '../components/FoodCard';
import RestaurantCard from '../components/RestaurantCard';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageLoader from '../components/PageLoader';
import { useFetch } from '../hooks/useFetch';
import { useFavorites } from '../hooks/useFavorites';
import { catalogApi } from '../services/api';
import { categoryEmoji } from '../utils/format';

const STEPS = [
  {
    icon: '🍕',
    title: 'Pick your craving',
    text: 'Browse approved restaurants and search dishes by name or category.',
  },
  {
    icon: '🛒',
    title: 'Fill your cart',
    text: 'Add dishes from one restaurant per order and check out with your delivery address.',
  },
  {
    icon: '🛵',
    title: 'Track to your door',
    text: 'Follow every status update from confirmed to out for delivery until it arrives.',
  },
];

const PROMISES = [
  {
    icon: '🧾',
    title: 'Transparent pricing',
    text: 'Delivery fee and 5% tax are shown upfront in your cart — the total you see is the total you pay.',
  },
  {
    icon: '📍',
    title: 'Live order tracking',
    text: 'Watch your order move from confirmed and preparing to picked up, out for delivery and delivered.',
  },
  {
    icon: '💳',
    title: 'Pay your way',
    text: 'Choose Cash on Delivery today, or place an online order — the payment gateway is coming soon.',
  },
  {
    icon: '↩️',
    title: 'Plans changed?',
    text: 'Cancel your order yourself while it is still pending or confirmed — no questions asked.',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');
  const [foodSearch, setFoodSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');

  const restaurantsState = useFetch(() => catalogApi.restaurants(), []);
  const foodCategoriesState = useFetch(() => catalogApi.foodCategories(), []);
  const restaurantCategoriesState = useFetch(() => catalogApi.restaurantCategories(), []);
  const foodsState = useFetch(
    () => catalogApi.foods({ search: foodSearch.trim(), category: activeCategory }),
    [foodSearch, activeCategory],
  );
  const { ids: favoriteIds, toggle: toggleFavorite } = useFavorites();

  const restaurants = restaurantsState.data || [];
  const foodCategories = foodCategoriesState.data || [];
  const restaurantCategories = restaurantCategoriesState.data || [];
  const foods = foodsState.data || [];

  function handleHeroSearch(event) {
    event.preventDefault();
    const query = heroQuery.trim();
    navigate(query ? `/restaurants?search=${encodeURIComponent(query)}` : '/restaurants');
  }

  function clearDishFilters() {
    setFoodSearch('');
    setActiveCategory('');
  }

  return (
    <>
      {/* ---------------- Hero ---------------- */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <span aria-hidden="true">⚡</span> Hot meals, zero hassle
            </span>
            <h1>
              Your favourite meals, <span className="text-accent">delivered</span> to your door.
            </h1>
            <p className="hero-lead">
              Discover top-rated kitchens near you, order in a few taps and follow every step from the
              stove to your doorstep.
            </p>

            <form className="hero-search" onSubmit={handleHeroSearch} role="search">
              <label htmlFor="hero-search-input" className="sr-only">
                Search restaurants or cuisines
              </label>
              <span className="hero-search-icon" aria-hidden="true">
                🔍
              </span>
              <input
                id="hero-search-input"
                type="search"
                placeholder="Search restaurants or cuisines…"
                value={heroQuery}
                onChange={(event) => setHeroQuery(event.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                Find Food
              </button>
            </form>

            {restaurantCategories.length > 0 && (
              <div className="hero-tags">
                <span className="hero-tags-label">Popular:</span>
                {restaurantCategories.slice(0, 4).map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/restaurants?category=${encodeURIComponent(cat.name)}`}
                    className="hero-tag"
                  >
                    {categoryEmoji(cat.name)} {cat.name}
                  </Link>
                ))}
              </div>
            )}

            <div className="hero-trust">
              <div>
                <strong>Fresh</strong>
                <span>made to order</span>
              </div>
              <div>
                <strong>Fast</strong>
                <span>live order tracking</span>
              </div>
              <div>
                <strong>Easy</strong>
                <span>cash or online</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-blob" aria-hidden="true" />
            <div className="hero-image-wrap">
              <img
                src={heroImage}
                alt="A delicious spread of freshly prepared food"
                className="hero-image"
              />
            </div>
            <div className="hero-float hero-float-top">
              <span className="hero-float-icon" aria-hidden="true">
                🛵
              </span>
              <div>
                <strong>Live tracking</strong>
                <span>Follow every order</span>
              </div>
            </div>
            <div className="hero-float hero-float-bottom">
              <span className="hero-stars" aria-hidden="true">
                ★★★★★
              </span>
              <div>
                <strong>Top-rated kitchens</strong>
                <span>Rated by real foodies</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Popular dishes ---------------- */}
      <section className="section home-foods" id="dishes">
        <div className="container">
          <div className="section-head section-head-center">
            <span className="section-eyebrow">Hungry already?</span>
            <h2 className="section-title">Popular dishes near you</h2>
            <p className="section-subtitle">
              Search by dish name or filter by category — every item comes straight from our kitchens.
            </p>
          </div>

          <div className="food-toolbar">
            <div className="search-field">
              <span aria-hidden="true">🔍</span>
              <label htmlFor="dish-search" className="sr-only">
                Search dishes
              </label>
              <input
                id="dish-search"
                type="search"
                placeholder="Search dishes, e.g. biryani, pizza, burger…"
                value={foodSearch}
                onChange={(event) => setFoodSearch(event.target.value)}
              />
              {foodSearch && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setFoodSearch('')}
                  aria-label="Clear dish search"
                >
                  ×
                </button>
              )}
            </div>
            <div className="chip-row" role="group" aria-label="Filter dishes by category">
              <button
                type="button"
                className={`chip${activeCategory === '' ? ' active' : ''}`}
                onClick={() => setActiveCategory('')}
              >
                All dishes
              </button>
              {foodCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`chip${activeCategory === cat.name ? ' active' : ''}`}
                  onClick={() => setActiveCategory(activeCategory === cat.name ? '' : cat.name)}
                >
                  {categoryEmoji(cat.name)} {cat.name}
                </button>
              ))}
            </div>
          </div>

          {foodCategoriesState.error && (
            <div className="alert alert-warning food-toolbar-error" role="alert">
              <span>Category filters couldn&apos;t load. {foodCategoriesState.error}</span>
              <button type="button" className="btn btn-outline btn-sm" onClick={foodCategoriesState.reload}>
                Retry
              </button>
            </div>
          )}

          {foodsState.loading && !foodsState.data ? (
            <PageLoader label="Finding delicious dishes…" />
          ) : foodsState.error ? (
            <ErrorState title="Couldn't load dishes" message={foodsState.error} onRetry={foodsState.reload} />
          ) : foods.length === 0 ? (
            <EmptyState
              icon="🔍"
              title="No dishes found"
              message="Try a different search or category — there's plenty more on the menu."
              action={
                <button type="button" className="btn btn-outline" onClick={clearDishFilters}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <>
              <div className="food-grid">
                {foods.slice(0, 8).map((food) => (
                  <FoodCard
                    key={food.id}
                    food={food}
                    favorite={favoriteIds.includes(food.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
              {foods.length > 8 && (
                <p className="grid-note">
                  Showing 8 of {foods.length} dishes — refine your search or pick a category to see more.
                </p>
              )}
            </>
          )}
        </div>
      </section>

      {/* ---------------- Popular restaurants ---------------- */}
      <section className="section section-muted home-restaurants">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="section-eyebrow">Top-rated kitchens</span>
              <h2 className="section-title">Popular restaurants</h2>
              <p className="section-subtitle">Handpicked kitchens loved by FoodFlow diners.</p>
            </div>
            <Link to="/restaurants" className="btn btn-outline">
              View all restaurants →
            </Link>
          </div>

          {restaurantsState.loading && !restaurantsState.data ? (
            <PageLoader label="Loading restaurants…" />
          ) : restaurantsState.error ? (
            <ErrorState
              title="Couldn't load restaurants"
              message={restaurantsState.error}
              onRetry={restaurantsState.reload}
            />
          ) : restaurants.length === 0 ? (
            <EmptyState
              icon="🍽️"
              title="No restaurants open yet"
              message="New kitchens are being approved right now. Please check back soon."
            />
          ) : (
            <div className="restaurant-grid">
              {restaurants.slice(0, 3).map((restaurant) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ---------------- Offers / Promises ---------------- */}
      <section className="section home-promises">
        <div className="container">
          <div className="section-head section-head-center">
            <span className="section-eyebrow">The FoodFlow promise</span>
            <h2 className="section-title">Good food, done right</h2>
            <p className="section-subtitle">
              Real benefits built into every order — no fine print, no gimmicks.
            </p>
          </div>
          <div className="promise-grid">
            {PROMISES.map((promise) => (
              <div key={promise.title} className="promise-card">
                <span className="promise-icon" aria-hidden="true">
                  {promise.icon}
                </span>
                <h3>{promise.title}</h3>
                <p>{promise.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- How it works ---------------- */}
      <section className="section section-muted home-steps">
        <div className="container">
          <div className="section-head section-head-center">
            <span className="section-eyebrow">How it works</span>
            <h2 className="section-title">From craving to doorstep in 3 steps</h2>
          </div>
          <div className="steps-grid">
            {STEPS.map((step, index) => (
              <div key={step.title} className="step-card">
                <span className="step-number">Step {index + 1}</span>
                <span className="step-icon" aria-hidden="true">
                  {step.icon}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- Partner callouts ---------------- */}
      <section className="section home-partners">
        <div className="container partner-grid">
          <div className="partner-card partner-card-owner">
            <span className="partner-tag">For restaurants</span>
            <h2>Run a kitchen? Reach more hungry customers.</h2>
            <p>
              List your menu, manage incoming orders as they arrive and track daily, weekly and monthly
              sales reports from one dashboard.
            </p>
            <Link to="/register?role=RESTAURANT_OWNER" className="btn btn-secondary">
              Register your restaurant
            </Link>
          </div>
          <div className="partner-card partner-card-rider">
            <span className="partner-tag">For riders</span>
            <h2>Deliver with FoodFlow and earn per delivery.</h2>
            <p>
              Pick up ready orders near you, update delivery status on the go and keep every hungry
              customer smiling.
            </p>
            <Link to="/register?role=DELIVERY_PARTNER" className="btn btn-secondary">
              Become a delivery partner
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------- Final CTA ---------------- */}
      <section className="cta-band">
        <div className="container cta-band-inner">
          <div>
            <h2>Hungry? Your next favourite meal is a click away.</h2>
            <p>Browse local kitchens, fill your cart and track it all the way to your door.</p>
          </div>
          <div className="cta-band-actions">
            <Link to="/restaurants" className="btn btn-secondary btn-lg">
              Order now
            </Link>
            <Link to="/register" className="btn btn-light-outline btn-lg">
              Create an account
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
