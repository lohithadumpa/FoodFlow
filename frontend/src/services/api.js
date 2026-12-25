/**
 * FoodFlow API client.
 * All application data comes from the Spring Boot REST API — nothing is
 * hardcoded or read from localStorage except the JWT access token.
 */
/**
 * Resolve the API base URL.
 * - Local development: Vite proxies /api to the local backend (see vite.config.js).
 * - Production (Vercel): VITE_API_URL is required and must point at the deployed
 *   Spring Boot backend origin or its full /api URL.
 */
function normalizeApiBase(rawValue) {
  const value = (rawValue || '').trim().replace(/\/+$/, '');
  if (!value) return '';
  return value.endsWith('/api') ? value : `${value}/api`;
}

const isLocalHostname = (hostname) =>
  ['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]'].includes((hostname || '').toLowerCase());

const isPlaceholderHost = (hostname) => {
  const host = (hostname || '').toLowerCase();
  return host === 'example.com' || host.endsWith('.example') || host.includes('your-backend');
};

const configuredApiBase = normalizeApiBase(
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '',
);

const browserHostname = typeof window !== 'undefined' ? window.location.hostname : '';
const servingLocally = isLocalHostname(browserHostname);

function getProductionApiConfigError(apiBase) {
  if (!apiBase) {
    return 'Production API URL is not configured. Set VITE_API_URL to your deployed backend URL in Vercel and redeploy.';
  }
  let parsed;
  try {
    parsed = new URL(apiBase);
  } catch {
    return 'VITE_API_URL is not a valid URL. Set it to your deployed backend URL and redeploy.';
  }
  if (!['http:', 'https:'].includes(parsed.protocol) || isPlaceholderHost(parsed.hostname)) {
    return 'VITE_API_URL must be the public URL of your deployed Spring Boot backend.';
  }
  if (isLocalHostname(parsed.hostname) && !servingLocally) {
    return 'VITE_API_URL points to localhost, which cannot be reached from the deployed website. Use your public backend URL and redeploy.';
  }
  return null;
}

// Local development uses the Vite /api proxy unless VITE_API_URL is explicitly set.
// Production builds never fall back to same-origin /api, which would hit the SPA rewrite.
const API_BASE = import.meta.env.DEV ? configuredApiBase || '/api' : configuredApiBase;
const apiConfigError = import.meta.env.DEV ? null : getProductionApiConfigError(API_BASE);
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

function fallbackErrorMessage(status) {
  if (status === 400) return 'The request could not be processed. Please check the submitted details.';
  if (status === 401) return 'Your session has expired. Please log in again.';
  if (status === 403) return 'You do not have permission to access this resource.';
  if (status === 404) return 'The requested resource was not found.';
  if (status === 409) return 'The request conflicts with existing data. Please refresh and try again.';
  if (status === 500) return 'The FoodFlow server encountered an error. Please try again later.';
  if (status === 502 || status === 503 || status === 504) {
    return 'The FoodFlow server is temporarily unavailable. Please try again in a moment.';
  }
  return `Request failed (HTTP ${status}).`;
}

export async function request(path, { method = 'GET', body, auth = true, signal } = {}) {
  if (apiConfigError) {
    throw new ApiError(apiConfigError, 0);
  }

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
    const message = data?.message || data?.error || fallbackErrorMessage(res.status);
    throw new ApiError(message, res.status, data?.fieldErrors || null);
  }

  if (text && data === null) {
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      throw new ApiError(
        'The FoodFlow API returned a web page instead of JSON. The frontend API URL is misconfigured or the backend is unavailable.',
        res.status,
      );
    }
    throw new ApiError('The FoodFlow API returned an invalid JSON response.', res.status);
  }

  return data;
}

function expectArray(data, label) {
  if (!Array.isArray(data)) {
    throw new ApiError(`The FoodFlow API returned an unexpected ${label} response.`, 0);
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
  restaurants: async (params) =>
    expectArray(await request(`/restaurants${qs(params)}`, { auth: false }), 'restaurant list'),
  restaurant: async (id) => {
    const data = await request(`/restaurants/${id}`, { auth: false });
    if (!data || typeof data !== 'object' || !data.restaurant || !Array.isArray(data.menu)) {
      throw new ApiError('The FoodFlow API returned an unexpected restaurant details response.', 0);
    }
    return data;
  },
  foods: async (params) =>
    expectArray(await request(`/foods${qs(params)}`, { auth: false }), 'food list'),
  food: async (id) => {
    const data = await request(`/foods/${id}`, { auth: false });
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.id == null) {
      throw new ApiError('The FoodFlow API returned an unexpected food item response.', 0);
    }
    return data;
  },
  foodCategories: async () =>
    expectArray(await request('/categories/food', { auth: false }), 'food category list'),
  restaurantCategories: async () =>
    expectArray(await request('/categories/restaurant', { auth: false }), 'restaurant category list'),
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
