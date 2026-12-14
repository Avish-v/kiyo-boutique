import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useStore } from './StoreContext';
import type { CartItem, Product } from '../types';

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  shippingFee: number;
  total: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (
    product: Product,
    selectedSize: string,
    selectedColor: string,
    quantity?: number
  ) => boolean;
  removeFromCart: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  updateItemSize: (key: string, newSize: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const CART_STORAGE_KEY = 'kiyo_cart_v1';

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { siteSettings, addToast, products } = useStore();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  // Keep cart maxStock & prices synchronized with live catalog
  const syncedItems = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.productCode, p]));
    return items.map((item) => {
      const live = productMap.get(item.productCode);
      if (!live) return item;
      return {
        ...item,
        price: live.price,
        image: live.image,
        maxStock: live.stock,
        quantity: Math.min(item.quantity, Math.max(1, live.stock)),
      };
    });
  }, [items, products]);

  const addToCart = useCallback(
    (product: Product, selectedSize: string, selectedColor: string, quantity = 1) => {
      if (product.stock <= 0) {
        addToast({
          type: 'error',
          title: 'Currently Out of Stock',
          description: `${product.name} is temporarily sold out.`,
        });
        return false;
      }

      const size = selectedSize || product.sizes[0] || 'Free Size';
      const color = selectedColor || product.colors[0]?.name || 'Default';
      const key = `${product.productCode}__${size}__${color}`;

      let added = false;
      setItems((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          const nextQty = existing.quantity + quantity;
          if (nextQty > product.stock) {
            addToast({
              type: 'error',
              title: 'Stock Limit Reached',
              description: `Only ${product.stock} piece(s) available for ${product.name}.`,
            });
            return prev;
          }
          added = true;
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: nextQty, maxStock: product.stock } : i
          );
        }

        if (quantity > product.stock) {
          addToast({
            type: 'error',
            title: 'Stock Limit Reached',
            description: `Only ${product.stock} piece(s) available.`,
          });
          return prev;
        }

        added = true;
        return [
          ...prev,
          {
            key,
            productId: product.id,
            productCode: product.productCode,
            name: product.name,
            category: product.category,
            fabric: product.fabric,
            price: product.price,
            image: product.image,
            selectedSize: size,
            selectedColor: color,
            quantity,
            maxStock: product.stock,
          },
        ];
      });

      if (added) {
        addToast({
          type: 'success',
          title: 'Added to Shopping Bag',
          description: `${product.name} (${size})`,
        });
      }
      return added;
    },
    [addToast]
  );

  const removeFromCart = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const updateQuantity = useCallback(
    (key: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) => prev.filter((i) => i.key !== key));
        return;
      }
      setItems((prev) =>
        prev.map((item) => {
          if (item.key !== key) return item;
          if (quantity > item.maxStock) {
            addToast({
              type: 'error',
              title: 'Maximum Available Stock',
              description: `Only ${item.maxStock} piece(s) in stock.`,
            });
            return { ...item, quantity: item.maxStock };
          }
          return { ...item, quantity };
        })
      );
    },
    [addToast]
  );

  const updateItemSize = useCallback((key: string, newSize: string) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.key !== key) return item;
        const newKey = `${item.productCode}__${newSize}__${item.selectedColor}`;
        return { ...item, key: newKey, selectedSize: newSize };
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => syncedItems.reduce((sum, item) => sum + item.quantity, 0),
    [syncedItems]
  );

  const subtotal = useMemo(
    () => syncedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [syncedItems]
  );

  const shippingFee = useMemo(() => {
    if (subtotal === 0) return 0;
    return subtotal >= siteSettings.freeShippingThresholdInr
      ? 0
      : siteSettings.shippingFeeInr;
  }, [subtotal, siteSettings]);

  const total = subtotal + shippingFee;

  return (
    <CartContext.Provider
      value={{
        items: syncedItems,
        itemCount,
        subtotal,
        shippingFee,
        total,
        isCartOpen,
        openCart: () => setIsCartOpen(true),
        closeCart: () => setIsCartOpen(false),
        addToCart,
        removeFromCart,
        updateQuantity,
        updateItemSize,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
