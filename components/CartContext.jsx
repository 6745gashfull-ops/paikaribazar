'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import {
  buildDirectOrderItem,
  cartReducer,
  getCartSummary,
  normalizeCartItem,
} from '@/lib/commerce';

const STORAGE_KEY = 'paikari_bazar_cart_v1';
const DIRECT_ORDER_KEY = 'paikari_bazar_direct_order_v1';
const CartContext = createContext(null);

function directOrderReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return action.item ? normalizeCartItem(action.item) : null;
    case 'SET':
      return action.item || null;
    case 'SET_QTY': {
      if (!state) return null;
      const cap = state.stock > 0 ? state.stock : 99;
      const nextQty = Math.max(1, Math.min(cap, Math.floor(Number(action.quantity) || 1)));
      return nextQty === state.quantity ? state : { ...state, quantity: nextQty };
    }
    case 'SYNC_CATALOG': {
      if (!state || !Array.isArray(action.products) || action.products.length === 0) return state;
      const synced = cartReducer([state], { type: 'SYNC_CATALOG', products: action.products });
      return synced.length > 0 ? synced[0] : null;
    }
    case 'CLEAR':
      return null;
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, []);
  const [directOrderItem, dispatchDirect] = useReducer(directOrderReducer, null);
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let hasStoredItems = false;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          hasStoredItems = true;
          dispatch({ type: 'HYDRATE', items: parsed });
        }
      }
      const rawDirect = window.sessionStorage.getItem(DIRECT_ORDER_KEY);
      if (rawDirect) {
        const parsedDirect = JSON.parse(rawDirect);
        if (parsedDirect) {
          hasStoredItems = true;
          dispatchDirect({ type: 'HYDRATE', item: parsedDirect });
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }

    if (hasStoredItems) {
      let active = true;
      fetch('/api/products', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && Array.isArray(data?.products)) {
            dispatch({ type: 'SYNC_CATALOG', products: data.products });
            dispatchDirect({ type: 'SYNC_CATALOG', products: data.products });
          }
        })
        .catch(() => {
          // Ignore silent background sync errors
        });
      return () => {
        active = false;
      };
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (directOrderItem) {
        window.sessionStorage.setItem(DIRECT_ORDER_KEY, JSON.stringify(directOrderItem));
      } else {
        window.sessionStorage.removeItem(DIRECT_ORDER_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [directOrderItem, hydrated]);

  const syncCatalog = useCallback((products) => {
    if (Array.isArray(products) && products.length > 0) {
      dispatch({ type: 'SYNC_CATALOG', products });
      dispatchDirect({ type: 'SYNC_CATALOG', products });
    }
  }, []);

  const startDirectOrder = useCallback((product, quantity = 1, size = undefined, variantName = undefined) => {
    const built = buildDirectOrderItem(product, size, quantity, variantName);
    if (!built) return false;
    dispatchDirect({ type: 'SET', item: built });
    try {
      window.sessionStorage.setItem(DIRECT_ORDER_KEY, JSON.stringify(built));
    } catch {
      // Ignore storage errors
    }
    return true;
  }, []);

  const setDirectOrderQuantity = useCallback((quantity) => {
    dispatchDirect({ type: 'SET_QTY', quantity });
  }, []);

  const clearDirectOrder = useCallback(() => {
    dispatchDirect({ type: 'CLEAR' });
    try {
      window.sessionStorage.removeItem(DIRECT_ORDER_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const summary = useMemo(() => getCartSummary(items), [items]);

  const value = useMemo(
    () => ({
      items,
      directOrderItem,
      hydrated,
      summary,
      isDrawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      addItem: (product, quantity = 1, openCart = false, size = undefined, variantName = undefined) => {
        dispatch({ type: 'ADD', product, quantity, size, variant_name: variantName });
        if (openCart) setDrawerOpen(true);
      },
      setQuantity: (id, quantity, size = undefined, lineKey = '', variantName = undefined) =>
        dispatch({ type: 'SET_QTY', id, quantity, size, lineKey, variant_name: variantName }),
      removeItem: (id, size = undefined, lineKey = '', variantName = undefined) =>
        dispatch({ type: 'REMOVE', id, size, lineKey, variant_name: variantName }),
      clearCart: () => dispatch({ type: 'CLEAR' }),
      startDirectOrder,
      setDirectOrderQuantity,
      clearDirectOrder,
      syncCatalog,
    }),
    [
      items,
      directOrderItem,
      hydrated,
      summary,
      isDrawerOpen,
      startDirectOrder,
      setDirectOrderQuantity,
      clearDirectOrder,
      syncCatalog,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('CartProvider পাওয়া যায়নি।');
  }
  return ctx;
}
