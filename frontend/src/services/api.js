/**
 * FoodFlow API client.
 * All application data comes from the Spring Boot REST API — nothing is
 * hardcoded or read from localStorage except the JWT access token.
 */
/**
 * Resolve the API base URL.
 * - Production (Vercel): set VITE_API_URL to the deployed backend origin
 *   (e.g. https://foodflow-api.onrender.com) or its full /api URL.
 * - Local development: when unset, requests go to /api and Vite proxies them
 *   to the local Spring Boot server.
 */
function resolveApiBase(rawValue) {
  const value = (rawValue || '').trim().replace(/\/+$/, '');
  if (!value) return '/api';
  return value.endsWith('/api') ? value : `${value}/api`;
}

const API_BASE = resolveApiBase(
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '',
);
const TOKEN_KEY = 'foodflow_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage may be unavailable in private browsing; the session still works in memory.
  }
}

export class ApiError extends Error {
  constructor(message, status, fieldErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function qs(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, value);
    }
  });
  const string = search.toString();
  return string ? `?${string}` : '';
}

export async function request(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = auth ? getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(
      'Unable to reach the server. Check your connection and make sure the FoodFlow backend is running.',
      0,
    );
  }

  if (res.status === 204) return null;

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const unavailableMessage =
      res.status === 502 || res.status === 503 || res.status === 504
        ? 'The FoodFlow server is temporarily unavailable. Please try again in a moment.'
        : `Request failed (HTTP ${res.status}).`;
    const message = data?.message || data?.error || unavailableMessage;
    throw new ApiError(message, res.status, data?.fieldErrors || null);
  }

  if (text && data === null) {
    // Typically an HTML page returned by a SPA rewrite when VITE_API_URL is
    // missing, or a proxy error page from an unavailable backend.
    throw new ApiError(
      'Unexpected response from the FoodFlow API. Check that the backend is running and VITE_API_URL is configured correctly.',
      res.status,
    );
  }

  return data;
}

// ---------------- Auth ----------------
export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, auth: false }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, auth: false }),
  me: () => request('/auth/me'),
};

// ---------------- Public catalog ----------------
export const catalogApi = {
  restaurants: (params) => request(`/restaurants${qs(params)}`, { auth: false }),
  restaurant: (id) => request(`/restaurants/${id}`, { auth: false }),
  foods: (params) => request(`/foods${qs(params)}`, { auth: false }),
  food: (id) => request(`/foods/${id}`, { auth: false }),
  foodCategories: () => request('/categories/food', { auth: false }),
  restaurantCategories: () => request('/categories/restaurant', { auth: false }),
};

// ---------------- Customer cart ----------------
export const cartApi = {
  get: () => request('/cart'),
  addItem: (foodItemId, quantity = 1) =>
    request('/cart/items', { method: 'POST', body: { foodItemId, quantity } }),
  updateQuantity: (itemId, quantity) =>
    request(`/cart/items/${itemId}`, { method: 'PUT', body: { quantity } }),
  removeItem: (itemId) => request(`/cart/items/${itemId}`, { method: 'DELETE' }),
  clear: () => request('/cart', { method: 'DELETE' }),
};

// ---------------- Customer orders ----------------
export const orderApi = {
  place: (payload) => request('/orders', { method: 'POST', body: payload }),
  mine: () => request('/orders'),
  get: (id) => request(`/orders/${id}`),
  cancel: (id, reason) => request(`/orders/${id}/cancel`, { method: 'PATCH', body: { reason } }),
};

// ---------------- Customer addresses ----------------
export const addressApi = {
  list: () => request('/addresses'),
  create: (payload) => request('/addresses', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/addresses/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => request(`/addresses/${id}`, { method: 'DELETE' }),
};

// ---------------- Favorites ----------------
export const favoriteApi = {
  list: () => request('/favorites'),
  ids: () => request('/favorites/ids'),
  add: (foodId) => request(`/favorites/${foodId}`, { method: 'POST' }),
  remove: (foodId) => request(`/favorites/${foodId}`, { method: 'DELETE' }),
};

// ---------------- Profile (any role) ----------------
export const userApi = {
  updateProfile: (payload) => request('/users/me', { method: 'PUT', body: payload }),
};

// ---------------- Restaurant owner ----------------
export const ownerApi = {
  dashboard: () => request('/restaurant/dashboard'),
  getProfile: () => request('/restaurant/profile'),
  updateProfile: (payload) => request('/restaurant/profile', { method: 'PUT', body: payload }),
  menu: () => request('/restaurant/menu'),
  addFood: (payload) => request('/restaurant/menu', { method: 'POST', body: payload }),
  updateFood: (id, payload) => request(`/restaurant/menu/${id}`, { method: 'PUT', body: payload }),
  setAvailability: (id, available) =>
    request(`/restaurant/menu/${id}/availability`, { method: 'PATCH', body: { available } }),
  deleteFood: (id) => request(`/restaurant/menu/${id}`, { method: 'DELETE' }),
  orders: (status) => request(`/restaurant/orders${qs({ status })}`),
  order: (id) => request(`/restaurant/orders/${id}`),
  acceptOrder: (id) => request(`/restaurant/orders/${id}/accept`, { method: 'PATCH' }),
  rejectOrder: (id, reason) =>
    request(`/restaurant/orders/${id}/reject`, { method: 'PATCH', body: { reason } }),
  updateOrderStatus: (id, payload) =>
    request(`/restaurant/orders/${id}/status`, { method: 'PATCH', body: payload }),
  reports: () => request('/restaurant/reports'),
};

// ---------------- Delivery partner ----------------
export const deliveryApi = {
  dashboard: () => request('/delivery/dashboard'),
  acceptOrder: (id) => request(`/delivery/orders/${id}/accept`, { method: 'POST' }),
  updateOrderStatus: (id, payload) =>
    request(`/delivery/orders/${id}/status`, { method: 'PATCH', body: payload }),
};

// ---------------- Admin ----------------
export const adminApi = {
  dashboard: () => request('/admin/dashboard'),
  users: (role) => request(`/admin/users${qs({ role })}`),
  setUserStatus: (id, active) =>
    request(`/admin/users/${id}/status`, { method: 'PATCH', body: { active } }),
  restaurants: () => request('/admin/restaurants'),
  approveRestaurant: (id) => request(`/admin/restaurants/${id}/approve`, { method: 'PATCH' }),
  rejectRestaurant: (id, reason) =>
    request(`/admin/restaurants/${id}/reject`, { method: 'PATCH', body: { reason } }),
  setRestaurantStatus: (id, status) =>
    request(`/admin/restaurants/${id}/status`, { method: 'PATCH', body: { status } }),
  deliveryPartners: () => request('/admin/delivery-partners'),
  orders: (status) => request(`/admin/orders${qs({ status })}`),
  assignOrder: (id, deliveryPartnerId) =>
    request(`/admin/orders/${id}/assign`, { method: 'POST', body: { deliveryPartnerId } }),
  foodCategories: () => request('/admin/categories/food'),
  createFoodCategory: (name) =>
    request('/admin/categories/food', { method: 'POST', body: { name } }),
  updateFoodCategory: (id, name) =>
    request(`/admin/categories/food/${id}`, { method: 'PUT', body: { name } }),
  deleteFoodCategory: (id) => request(`/admin/categories/food/${id}`, { method: 'DELETE' }),
  restaurantCategories: () => request('/admin/categories/restaurant'),
  createRestaurantCategory: (name) =>
    request('/admin/categories/restaurant', { method: 'POST', body: { name } }),
  updateRestaurantCategory: (id, name) =>
    request(`/admin/categories/restaurant/${id}`, { method: 'PUT', body: { name } }),
  deleteRestaurantCategory: (id) =>
    request(`/admin/categories/restaurant/${id}`, { method: 'DELETE' }),
};
