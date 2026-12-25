import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { cartApi } from '../services/api';

const CartContext = createContext(null);

/**
 * Server-backed cart for the authenticated customer.
 * The cart lives in MySQL; this context mirrors it and keeps every page in sync.
 */
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [state, setState] = useState({ ownerId: null, data: null });
  const isCustomer = Boolean(user) && user.role === 'CUSTOMER';
  const uid = user ? user.id : null;

  // Load the cart whenever the logged-in customer changes.
  useEffect(() => {
    if (!isCustomer) return undefined;
    let cancelled = false;
    cartApi
      .get()
      .then((data) => {
        if (!cancelled) setState({ ownerId: uid, data });
      })
      .catch(() => {
        if (!cancelled) setState({ ownerId: uid, data: null });
      });
    return () => {
      cancelled = true;
    };
  }, [isCustomer, uid]);

  // Drop cached cart when the user logs out or a non-customer is active.
  useEffect(() => {
    if (isCustomer) return;
    if (state.ownerId !== null || state.data !== null) {
      Promise.resolve().then(() => setState({ ownerId: null, data: null }));
    }
  }, [isCustomer, state.ownerId, state.data]);

  const ownsCart = isCustomer && state.ownerId === uid;
  const cart = ownsCart ? state.data : null;
  const loading = isCustomer && !ownsCart;

  const store = useCallback((data) => setState({ ownerId: uid, data }), [uid]);

  const refresh = useCallback(async () => {
    if (!isCustomer) return null;
    const data = await cartApi.get();
    store(data);
    return data;
  }, [isCustomer, store]);

  const addItem = useCallback(
    async (foodItemId, quantity = 1) => {
      const data = await cartApi.addItem(foodItemId, quantity);
      store(data);
      return data;
    },
    [store],
  );

  const updateQuantity = useCallback(
    async (itemId, quantity) => {
      const data = await cartApi.updateQuantity(itemId, quantity);
      store(data);
      return data;
    },
    [store],
  );

  const removeItem = useCallback(
    async (itemId) => {
      const data = await cartApi.removeItem(itemId);
      store(data);
      return data;
    },
    [store],
  );

  const clearCart = useCallback(async () => {
    const data = await cartApi.clear();
    store(data);
    return data;
  }, [store]);

  const value = useMemo(
    () => ({
      cart,
      loading,
      itemCount: cart?.totalItems ?? 0,
      refresh,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [cart, loading, refresh, addItem, updateQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
