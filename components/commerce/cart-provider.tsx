'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { CartLineInput } from '@/lib/commerce/types';
import { getProductBySlug } from '@/lib/commerce/products';

const STORAGE_KEY = 'northstar-cart-v1';

type CartContextValue = {
  lines: CartLineInput[];
  itemCount: number;
  addItem: (slug: string) => void;
  updateQuantity: (slug: string, quantity: number) => void;
  removeItem: (slug: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function parseStoredCart(value: string | null): CartLineInput[] {
  if (!value) return [];

  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (line): line is CartLineInput =>
        typeof line === 'object' &&
        line !== null &&
        typeof (line as CartLineInput).slug === 'string' &&
        Number.isInteger((line as CartLineInput).quantity) &&
        (line as CartLineInput).quantity > 0 &&
        (line as CartLineInput).quantity <= 10 &&
        Boolean(getProductBySlug((line as CartLineInput).slug)),
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLineInput[]>([]);
  const [hasHydrated, setHasHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      try {
        setLines(parseStoredCart(window.localStorage.getItem(STORAGE_KEY)));
      } catch { /* Storage can be disabled; the in-memory bag still works. */ }
      setHasHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (hasHydrated) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
      } catch { /* Persistence is best-effort and device-local only. */ }
    }
  }, [hasHydrated, lines]);

  const addItem = useCallback((slug: string) => {
    const product = getProductBySlug(slug);
    if (!product) return;
    const limit = Math.min(product.stock, 10);
    setLines((current) => {
      const existing = current.find((line) => line.slug === slug);
      if (!existing) return [...current, { slug, quantity: 1 }];
      return current.map((line) =>
        line.slug === slug
          ? { ...line, quantity: Math.min(line.quantity + 1, limit) }
          : line,
      );
    });
  }, []);

  const updateQuantity = useCallback((slug: string, quantity: number) => {
    const product = getProductBySlug(slug);
    if (!product || !Number.isInteger(quantity)) return;
    if (quantity <= 0) {
      setLines((current) => current.filter((line) => line.slug !== slug));
      return;
    }

    setLines((current) =>
      current.map((line) =>
        line.slug === slug
          ? { ...line, quantity: Math.min(Math.max(quantity, 1), 10, product.stock) }
          : line,
      ),
    );
  }, []);

  const removeItem = useCallback((slug: string) => {
    setLines((current) => current.filter((line) => line.slug !== slug));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);
  const itemCount = lines.reduce((total, line) => total + line.quantity, 0);

  const value = useMemo(
    () => ({
      lines,
      itemCount,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [addItem, clearCart, itemCount, lines, removeItem, updateQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
