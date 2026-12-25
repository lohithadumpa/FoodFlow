import DashboardLayout from '../../layouts/DashboardLayout';

const NAV = [
  { to: '/admin/dashboard', label: 'Overview', icon: '📊', end: true },
  { to: '/admin/users', label: 'Users', icon: '👥' },
  { to: '/admin/restaurants', label: 'Restaurants', icon: '🏪' },
  { to: '/admin/delivery-partners', label: 'Delivery Partners', icon: '🛵' },
  { to: '/admin/orders', label: 'Orders', icon: '🧾' },
  { to: '/admin/categories', label: 'Categories', icon: '🏷️' },
];

export default function AdminLayout() {
  return <DashboardLayout roleLabelText="Administrator" nav={NAV} />;
}
