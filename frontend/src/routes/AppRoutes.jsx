import { Navigate, Route, Routes } from 'react-router-dom';

import CustomerLayout from '../layouts/CustomerLayout';
import RoleRoute from './RoleRoute';

// Public + customer pages
import Home from '../pages/Home';
import Restaurants from '../pages/Restaurants';
import RestaurantDetails from '../pages/RestaurantDetails';
import Cart from '../pages/Cart';
import Checkout from '../pages/Checkout';
import OrderConfirmation from '../pages/OrderConfirmation';
import MyOrders from '../pages/MyOrders';
import OrderTracking from '../pages/OrderTracking';
import Favorites from '../pages/Favorites';
import Profile from '../pages/Profile';
import NotFound from '../pages/NotFound';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';

// Restaurant owner
import OwnerLayout from '../pages/restaurant/OwnerLayout';
import OwnerDashboard from '../pages/restaurant/OwnerDashboard';
import OwnerOrders from '../pages/restaurant/OwnerOrders';
import OwnerMenu from '../pages/restaurant/OwnerMenu';
import OwnerReports from '../pages/restaurant/OwnerReports';
import OwnerProfile from '../pages/restaurant/OwnerProfile';

// Delivery partner
import DeliveryLayout from '../pages/delivery/DeliveryLayout';
import DeliveryDashboard from '../pages/delivery/DeliveryDashboard';
import DeliveryAvailable from '../pages/delivery/DeliveryAvailable';
import DeliveryHistory from '../pages/delivery/DeliveryHistory';

// Admin
import AdminLayout from '../pages/admin/AdminLayout';
import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminRestaurants from '../pages/admin/AdminRestaurants';
import AdminDeliveryPartners from '../pages/admin/AdminDeliveryPartners';
import AdminOrders from '../pages/admin/AdminOrders';
import AdminCategories from '../pages/admin/AdminCategories';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Customer storefront: shared navbar + footer shell */}
      <Route path="/" element={<CustomerLayout />}>
        <Route index element={<Home />} />
        <Route path="restaurants" element={<Restaurants />} />
        <Route path="restaurants/:id" element={<RestaurantDetails />} />
        <Route path="cart" element={<Cart />} />

        <Route
          path="checkout"
          element={
            <RoleRoute role="CUSTOMER">
              <Checkout />
            </RoleRoute>
          }
        />
        <Route
          path="order-confirmation/:id"
          element={
            <RoleRoute role="CUSTOMER">
              <OrderConfirmation />
            </RoleRoute>
          }
        />
        <Route
          path="my-orders"
          element={
            <RoleRoute role="CUSTOMER">
              <MyOrders />
            </RoleRoute>
          }
        />
        <Route
          path="track-order/:id"
          element={
            <RoleRoute role="CUSTOMER">
              <OrderTracking />
            </RoleRoute>
          }
        />
        <Route
          path="favorites"
          element={
            <RoleRoute role="CUSTOMER">
              <Favorites />
            </RoleRoute>
          }
        />
        <Route
          path="profile"
          element={
            <RoleRoute role="CUSTOMER">
              <Profile />
            </RoleRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Legacy dashboard URLs from the original frontend */}
      <Route path="/restaurant-dashboard" element={<Navigate to="/restaurant/dashboard" replace />} />
      <Route path="/delivery-dashboard" element={<Navigate to="/delivery/dashboard" replace />} />
      <Route path="/admin-dashboard" element={<Navigate to="/admin/dashboard" replace />} />

      {/* Restaurant owner dashboard */}
      <Route
        path="/restaurant"
        element={
          <RoleRoute role="RESTAURANT_OWNER">
            <OwnerLayout />
          </RoleRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<OwnerDashboard />} />
        <Route path="orders" element={<OwnerOrders />} />
        <Route path="menu" element={<OwnerMenu />} />
        <Route path="reports" element={<OwnerReports />} />
        <Route path="profile" element={<OwnerProfile />} />
        <Route path="*" element={<Navigate to="/restaurant/dashboard" replace />} />
      </Route>

      {/* Delivery partner dashboard */}
      <Route
        path="/delivery"
        element={
          <RoleRoute role="DELIVERY_PARTNER">
            <DeliveryLayout />
          </RoleRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DeliveryDashboard />} />
        <Route path="available" element={<DeliveryAvailable />} />
        <Route path="history" element={<DeliveryHistory />} />
        <Route path="*" element={<Navigate to="/delivery/dashboard" replace />} />
      </Route>

      {/* Admin dashboard */}
      <Route
        path="/admin"
        element={
          <RoleRoute role="ADMIN">
            <AdminLayout />
          </RoleRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="restaurants" element={<AdminRestaurants />} />
        <Route path="delivery-partners" element={<AdminDeliveryPartners />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="categories" element={<AdminCategories />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
