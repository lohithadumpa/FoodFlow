import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { favoriteApi } from '../services/api';

/**
 * Loads the logged-in customer's favorite food IDs and exposes a toggle
 * that persists through the REST API.
 */
export function useFavorites() {
  const { user } = useAuth();
  const toast = useToast();
  const isCustomer = Boolean(user) && user.role === 'CUSTOMER';
  const userId = user ? user.id : null;
  const [ids, setIds] = useState([]);

  useEffect(() => {
    if (!isCustomer) return undefined;
    let cancelled = false;
    favoriteApi
      .ids()
      .then((list) => {
        if (!cancelled) setIds(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setIds([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isCustomer, userId]);

  const toggle = useCallback(
    async (foodId) => {
      if (!isCustomer) return false;
      const exists = ids.includes(foodId);
      try {
        const next = exists ? await favoriteApi.remove(foodId) : await favoriteApi.add(foodId);
        setIds(Array.isArray(next) ? next : []);
        toast.success(exists ? 'Removed from favorites' : 'Added to favorites');
        return true;
      } catch (err) {
        toast.error(err.message || 'Could not update favorites.');
        return false;
      }
    },
    [ids, isCustomer, toast],
  );

  return { ids: isCustomer ? ids : [], toggle, isCustomer };
}

export default useFavorites;
