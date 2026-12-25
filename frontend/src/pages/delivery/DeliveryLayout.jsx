import DashboardLayout from '../../layouts/DashboardLayout';

const NAV = [
  { to: '/delivery/dashboard', label: 'Overview', icon: '📊', end: true },
  { to: '/delivery/available', label: 'Available Orders', icon: '📦' },
  { to: '/delivery/history', label: 'History & Earnings', icon: '💰' },
];

export default function DeliveryLayout() {
  return <DashboardLayout roleLabelText="Delivery Partner" nav={NAV} />;
}
