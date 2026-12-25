import { Link, useSearchParams } from 'react-router-dom';
import RestaurantCard from '../components/RestaurantCard';
import PageLoader from '../components/PageLoader';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import { useFetch } from '../hooks/useFetch';
import { catalogApi } from '../services/api';

export default function Restaurants() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const sort = searchParams.get('sort') || '';

  const categoriesState = useFetch(() => catalogApi.restaurantCategories(), []);
  const { data, loading, error, reload } = useFetch(
    () => catalogApi.restaurants({ search: search.trim(), category, sort }),
    [search, category, sort],
  );

  const categories = categoriesState.data || [];
  const restaurants = data || [];
  const hasFilters = Boolean(search || category || sort);

  function updateParam(key, value) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === 'search' },
    );
  }

  function clearFilters() {
    setSearchParams({}, { replace: true });
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Restaurants</span>
          </nav>
          <span className="eyebrow">Explore kitchens</span>
          <h1>Find your next favourite meal</h1>
          <p>
            Browse all approved FoodFlow restaurants. Search by name or cuisine, filter by category and
            sort by what matters to you.
          </p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <form className="filters-card" onSubmit={(event) => event.preventDefault()} aria-label="Restaurant filters">
            <div className="field grow">
              <label htmlFor="filter-search">Search restaurants</label>
              <div className="search-field">
                <span aria-hidden="true">🔍</span>
                <input
                  id="filter-search"
                  type="search"
                  placeholder="Restaurant name, cuisine or city…"
                  value={search}
                  onChange={(event) => updateParam('search', event.target.value)}
                />
                {search && (
                  <button
                    type="button"
                    className="search-clear"
                    onClick={() => updateParam('search', '')}
                    aria-label="Clear search"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <div className="field filter-field">
              <label htmlFor="filter-category">Cuisine category</label>
              <select
                id="filter-category"
                className="input"
                value={category}
                onChange={(event) => updateParam('category', event.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field filter-field">
              <label htmlFor="filter-sort">Sort by</label>
              <select
                id="filter-sort"
                className="input"
                value={sort}
                onChange={(event) => updateParam('sort', event.target.value)}
              >
                <option value="">Top rated</option>
                <option value="deliveryTime">Fastest delivery</option>
                <option value="fee">Lowest delivery fee</option>
                <option value="name">Name (A–Z)</option>
              </select>
            </div>

            {hasFilters && (
              <button type="button" className="btn btn-ghost filters-clear" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </form>

          <div className="results-head">
            <p>
              {loading && !data
                ? 'Searching kitchens…'
                : `Showing ${restaurants.length} ${restaurants.length === 1 ? 'restaurant' : 'restaurants'}`}
              {search ? ` for “${search}”` : ''}
              {category ? ` in ${category}` : ''}
            </p>
          </div>

          {loading && !data ? (
            <PageLoader label="Loading restaurants…" />
          ) : error ? (
            <ErrorState title="Couldn't load restaurants" message={error} onRetry={reload} />
          ) : restaurants.length === 0 ? (
            <EmptyState
              icon="🍽️"
              title="No restaurants match your filters"
              message="Try a different search term or clear the filters to see every kitchen on FoodFlow."
              action={
                <button type="button" className="btn btn-primary" onClick={clearFilters}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className="restaurant-grid">
              {restaurants.map((restaurant) => (
                <RestaurantCard key={restaurant.id} restaurant={restaurant} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
