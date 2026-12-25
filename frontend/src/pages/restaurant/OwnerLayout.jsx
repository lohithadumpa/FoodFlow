import DashboardLayout from '../../layouts/DashboardLayout';

const NAV = [
  { to: '/restaurant/dashboard', label: 'Overview', icon: '📊', end: true },
  { to: '/restaurant/orders', label: 'Orders', icon: '🧾' },
  { to: '/restaurant/menu', label: 'Menu', icon: '🍽️' },
  { to: '/restaurant/reports', label: 'Reports', icon: '📈' },
  { to: '/restaurant/profile', label: 'Restaurant Profile', icon: '🏪' },
];

export default function OwnerLayout() {
  return <DashboardLayout roleLabelText="Restaurant Owner" nav={NAV} />;
}
