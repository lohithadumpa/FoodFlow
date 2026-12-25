import PageLoader from '../../components/PageLoader';
import ErrorState from '../../components/ErrorState';
import CategoryManager from '../../components/CategoryManager';
import { useFetch } from '../../hooks/useFetch';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';

export default function AdminCategories() {
  const toast = useToast();
  const foodState = useFetch(() => adminApi.foodCategories(), []);
  const restaurantState = useFetch(() => adminApi.restaurantCategories(), []);

  async function createFood(name) {
    try {
      await adminApi.createFoodCategory(name);
      toast.success(`Food category “${name}” added.`);
      foodState.reload();
    } catch (err) {
      throw new Error(err.message || 'Could not add this category.', { cause: err });
    }
  }

  async function updateFood(id, name) {
    try {
      await adminApi.updateFoodCategory(id, name);
      toast.success('Food category renamed.');
      foodState.reload();
    } catch (err) {
      throw new Error(err.message || 'Could not rename this category.', { cause: err });
    }
  }

  async function deleteFood(id) {
    try {
      await adminApi.deleteFoodCategory(id);
      toast.success('Food category deleted.');
      foodState.reload();
    } catch (err) {
      throw new Error(err.message || 'Could not delete this category.', { cause: err });
    }
  }

  async function createRestaurant(name) {
    try {
      await adminApi.createRestaurantCategory(name);
      toast.success(`Restaurant category “${name}” added.`);
      restaurantState.reload();
    } catch (err) {
      throw new Error(err.message || 'Could not add this category.', { cause: err });
    }
  }

  async function updateRestaurant(id, name) {
    try {
      await adminApi.updateRestaurantCategory(id, name);
      toast.success('Restaurant category renamed.');
      restaurantState.reload();
    } catch (err) {
      throw new Error(err.message || 'Could not rename this category.', { cause: err });
    }
  }

  async function deleteRestaurant(id) {
    try {
      await adminApi.deleteRestaurantCategory(id);
      toast.success('Restaurant category deleted.');
      restaurantState.reload();
    } catch (err) {
      throw new Error(err.message || 'Could not delete this category.', { cause: err });
    }
  }

  return (
    <div className="dash-page">
      <div className="page-head">
        <div>
          <span className="section-eyebrow">Catalog settings</span>
          <h2 className="dash-page-title">Categories</h2>
          <p className="page-subtitle">
            Organise dishes and restaurants so customers can browse and filter with ease.
          </p>
        </div>
      </div>

      <div className="alert alert-info">
        <strong>How categories are used:</strong> food categories power the dish filter chips on the
        home page and menus; restaurant categories power the home page cuisine chips and the
        storefront filters. Renaming updates everywhere instantly. A category can&apos;t be deleted
        while any dish or restaurant is still using it.
      </div>

      <div className="categories-grid">
        {foodState.loading && !foodState.data ? (
          <div className="card card-pad">
            <PageLoader label="Loading food categories…" compact />
          </div>
        ) : foodState.error ? (
          <div className="card card-pad">
            <ErrorState
              title="Couldn't load food categories"
              message={foodState.error}
              onRetry={foodState.reload}
            />
          </div>
        ) : (
          <CategoryManager
            title="Food categories"
            description="Group dishes like Biryani, Pizza, Burgers, Desserts and Beverages."
            icon="🍲"
            items={foodState.data || []}
            onCreate={createFood}
            onUpdate={updateFood}
            onDelete={deleteFood}
          />
        )}

        {restaurantState.loading && !restaurantState.data ? (
          <div className="card card-pad">
            <PageLoader label="Loading restaurant categories…" compact />
          </div>
        ) : restaurantState.error ? (
          <div className="card card-pad">
            <ErrorState
              title="Couldn't load restaurant categories"
              message={restaurantState.error}
              onRetry={restaurantState.reload}
            />
          </div>
        ) : (
          <CategoryManager
            title="Restaurant categories"
            description="Group restaurants by style — Biryani, Pizza, Burgers, South Indian and more."
            icon="🏷️"
            items={restaurantState.data || []}
            onCreate={createRestaurant}
            onUpdate={updateRestaurant}
            onDelete={deleteRestaurant}
          />
        )}
      </div>
    </div>
  );
}
