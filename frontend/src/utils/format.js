// Formatting and display helpers shared across the app.

export function formatCurrency(value) {
  const amount = Number(value ?? 0);
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatCompactCurrency(value) {
  const amount = Number(value ?? 0);
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

function toValidDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value) {
  const date = toValidDate(value);
  if (!date) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  const date = toValidDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortDate(value) {
  const date = toValidDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatTime(value) {
  const date = toValidDate(value);
  if (!date) return '—';
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function formatDayLabel(value) {
  const date = toValidDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
}

export function formatMonthLabel(value) {
  const date = toValidDate(value);
  if (!date) return '—';
  return date.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

export function initials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

export function pluralize(count, singular, plural) {
  return `${count} ${count === 1 ? singular : plural || `${singular}s`}`;
}

// ---------------- Order lifecycle ----------------

export const ORDER_FLOW = [
  'PENDING',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'ASSIGNED_TO_DELIVERY',
  'PICKED_UP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

export const TERMINAL_ORDER_STATUSES = ['DELIVERED', 'CANCELLED', 'REJECTED'];

const ORDER_STATUS = {
  PENDING: { label: 'Pending', tone: 'amber' },
  CONFIRMED: { label: 'Confirmed', tone: 'blue' },
  PREPARING: { label: 'Preparing', tone: 'orange' },
  READY_FOR_PICKUP: { label: 'Ready for pickup', tone: 'purple' },
  ASSIGNED_TO_DELIVERY: { label: 'Rider assigned', tone: 'blue' },
  PICKED_UP: { label: 'Picked up', tone: 'teal' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', tone: 'orange' },
  DELIVERED: { label: 'Delivered', tone: 'green' },
  REJECTED: { label: 'Rejected', tone: 'red' },
  CANCELLED: { label: 'Cancelled', tone: 'gray' },
};

const ORDER_STEP_HINTS = {
  PENDING: 'Order placed — waiting for the restaurant to accept it.',
  CONFIRMED: 'The restaurant accepted your order.',
  PREPARING: 'Your food is being freshly prepared.',
  READY_FOR_PICKUP: 'Packed and waiting for a delivery partner to pick it up.',
  ASSIGNED_TO_DELIVERY: 'A delivery partner is heading to the restaurant.',
  PICKED_UP: 'Your order has been picked up from the restaurant.',
  OUT_FOR_DELIVERY: 'Your order is on its way to you.',
  DELIVERED: 'Delivered. Enjoy your meal!',
};

export function orderStatusMeta(status) {
  return ORDER_STATUS[status] || { label: status || 'Unknown', tone: 'gray' };
}

export function orderStepHint(status) {
  return ORDER_STEP_HINTS[status] || '';
}

const RESTAURANT_STATUS = {
  PENDING: { label: 'Pending approval', tone: 'amber' },
  APPROVED: { label: 'Approved', tone: 'green' },
  REJECTED: { label: 'Rejected', tone: 'red' },
  SUSPENDED: { label: 'Suspended', tone: 'gray' },
};

export function restaurantStatusMeta(status) {
  return RESTAURANT_STATUS[status] || { label: status || 'Unknown', tone: 'gray' };
}

const PAYMENT_STATUS = {
  PENDING: { label: 'Payment pending', tone: 'amber' },
  PAID: { label: 'Paid', tone: 'green' },
  FAILED: { label: 'Payment failed', tone: 'red' },
  REFUNDED: { label: 'Refunded', tone: 'blue' },
};

export function paymentStatusMeta(status) {
  return PAYMENT_STATUS[status] || { label: status || 'Unknown', tone: 'gray' };
}

export function paymentMethodLabel(method) {
  if (method === 'COD') return 'Cash on Delivery';
  if (method === 'ONLINE') return 'Online Payment';
  return method || '—';
}

export function roleLabel(role) {
  switch (role) {
    case 'CUSTOMER':
      return 'Customer';
    case 'RESTAURANT_OWNER':
      return 'Restaurant Owner';
    case 'DELIVERY_PARTNER':
      return 'Delivery Partner';
    case 'ADMIN':
      return 'Administrator';
    default:
      return role || 'User';
  }
}

export function roleHome(role) {
  switch (role) {
    case 'RESTAURANT_OWNER':
      return '/restaurant/dashboard';
    case 'DELIVERY_PARTNER':
      return '/delivery/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
    default:
      return '/';
  }
}

// ---------------- Categories ----------------

const CATEGORY_EMOJI = {
  biryani: '🍛',
  pizza: '🍕',
  burgers: '🍔',
  'south indian': '🥘',
  snacks: '🍟',
  'main course': '🍽️',
  desserts: '🍰',
  beverages: '🥤',
  'multi-cuisine': '🍱',
  'desserts & beverages': '🍰',
  chinese: '🥡',
  italian: '🍝',
};

export function categoryEmoji(name) {
  const key = String(name || '').trim().toLowerCase();
  if (CATEGORY_EMOJI[key]) return CATEGORY_EMOJI[key];
  if (key.includes('biryani') || key.includes('rice')) return '🍛';
  if (key.includes('pizza')) return '🍕';
  if (key.includes('burger')) return '🍔';
  if (key.includes('south')) return '🥘';
  if (key.includes('snack')) return '🍟';
  if (key.includes('dessert') || key.includes('sweet')) return '🍰';
  if (key.includes('beverage') || key.includes('drink')) return '🥤';
  if (key.includes('main')) return '🍽️';
  return '🍴';
}
