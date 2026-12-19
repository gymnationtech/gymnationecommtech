'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { apiClient } from '../lib/api';
import { useCustomerAuth } from './CustomerAuthContext';

export interface CartItem {
  id: string; // variantId
  productId: string;
  name: string;
  variantLabel: string;
  pricePaise: number;
  image?: string;
  qty: number;
  sku: string;
  weightGrams?: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (id: string) => void;
  updateQty: (id: string, qty: number) => void;
  clearCart: () => void;
  subtotalPaise: number;
  totalCount: number;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { customer, token } = useCustomerAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const hasHydratedRef = useRef(false);

  const hasCustomerToken = () => {
    try {
      return Boolean(token) || (typeof window !== 'undefined' && Boolean(localStorage.getItem('gn_customer_token')));
    } catch {
      return false;
    }
  };

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('gymnation_cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setItems(
            parsed.filter(
              (i: CartItem) => i?.id && !i.id.startsWith('cart_') && !i.id.startsWith('var_')
            )
          );
        }
      }
    } catch {
      // ignore
    } finally {
      hasHydratedRef.current = true;
    }
  }, []);

  // Sync DB Cart whenever customer logs in (merge guest items only once, never re-add on refresh)
  useEffect(() => {
    const syncDbCart = async () => {
      if (!customer && !hasCustomerToken()) return;
      try {
        const hasPendingGuestItems = localStorage.getItem('gymnation_cart_guest_pending') === '1';
        if (hasPendingGuestItems) {
          localStorage.removeItem('gymnation_cart_guest_pending');
          const localSaved = localStorage.getItem('gymnation_cart');
          const localItems: CartItem[] = localSaved ? JSON.parse(localSaved) : [];
          for (const li of localItems) {
            if (li?.id && !li.id.startsWith('var_') && !li.id.startsWith('cart_')) {
              await apiClient.post('/cart/items', { variantId: li.id, qty: li.qty }).catch(() => {});
            }
          }
        }
        const res = await apiClient.get('/cart');
        const dbItems = res.data?.data?.items;
        if (Array.isArray(dbItems)) {
          const mapped: CartItem[] = dbItems.map((ci: any) => ({
            id: ci.variantId,
            productId: ci.variant?.productId || '',
            name: ci.variant?.product?.name || 'Product',
            variantLabel: ci.variant?.label || 'Standard',
            pricePaise: ci.variant?.price || 0,
            image: ci.variant?.product?.images?.[0]?.url || '',
            qty: ci.qty || 1,
            sku: ci.variant?.sku || 'GN-SKU',
            weightGrams: ci.variant?.weightGrams || 500,
          }));
          setItems(mapped);
        }
      } catch {
        // ignore if token expired
      }
    };
    syncDbCart();
  }, [customer, token]);

  // Refresh live prices from PostgreSQL whenever CartDrawer opens or on initial load
  useEffect(() => {
    if (!isDrawerOpen || items.length === 0) return;
    let active = true;
    const refreshLiveCartPrices = async () => {
      try {
        const res = await apiClient.post('/cart/validate', {
          items: items.map((it) => ({ variantId: it.id, qty: it.qty })),
          paymentMethod: 'ONLINE',
        });
        const validatedItems = res.data?.data?.items;
        if (active && Array.isArray(validatedItems) && validatedItems.length > 0) {
          const priceMap = new Map<string, any>(
            validatedItems.map((vi: any) => [vi.variantId, vi])
          );
          setItems((prev) =>
            prev.map((it) => {
              const live = priceMap.get(it.id);
              if (!live) return it;
              return {
                ...it,
                pricePaise: live.unitPrice ?? it.pricePaise,
                name: live.productName ? `${live.productName}` : it.name,
                variantLabel: live.variantLabel || it.variantLabel,
              };
            })
          );
        }
      } catch {
        // ignore
      }
    };
    refreshLiveCartPrices();
    return () => {
      active = false;
    };
  }, [isDrawerOpen]);

  // Save to localStorage
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    try {
      localStorage.setItem('gymnation_cart', JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const addItem = (item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id
            ? { ...i, qty: i.qty + item.qty, pricePaise: item.pricePaise, name: item.name, variantLabel: item.variantLabel }
            : i
        );
      }
      return [...prev, item];
    });
    setIsDrawerOpen(true);

    if (hasCustomerToken() && item.id && !item.id.startsWith('var_') && !item.id.startsWith('cart_')) {
      apiClient.post('/cart/items', { variantId: item.id, qty: item.qty }).catch(() => {});
    } else {
      try {
        localStorage.setItem('gymnation_cart_guest_pending', '1');
      } catch {
        // ignore
      }
    }
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (hasCustomerToken()) {
      apiClient.delete(`/cart/items/${id}`).catch(() => {});
    }
  };

  const updateQty = (id: string, qty: number) => {
    if (qty <= 0) {
      removeItem(id);
      return;
    }
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, qty } : i)));
    if (hasCustomerToken()) {
      apiClient.put(`/cart/items/${id}`, { qty }).catch(() => {});
    }
  };

  const clearCart = () => {
    setItems([]);
    if (hasCustomerToken()) {
      apiClient.delete('/cart').catch(() => {});
    }
  };

  const subtotalPaise = items.reduce((sum, item) => sum + item.pricePaise * item.qty, 0);
  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQty,
        clearCart,
        subtotalPaise,
        totalCount,
        isDrawerOpen,
        setIsDrawerOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
