import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Product, CartItem } from '../types';
import { useAuth } from './AuthContext';
import { api } from '../services/api';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number, selectedVolume?: string) => void;
  removeFromCart: (productId: string, selectedVolume?: string) => void;
  updateQuantity: (productId: string, quantity: number, selectedVolume?: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  freeShippingThreshold: number;
  amountToFreeShipping: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  lastAddedItem: Product | null;
  notificationMessage: string | null;
  dismissNotification: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const FREE_SHIPPING_THRESHOLD = 150;

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('grace_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [lastAddedItem, setLastAddedItem] = useState<Product | null>(null);
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null);
  const mergedForUserRef = useRef<string | null>(null);
  const itemsRef = useRef<CartItem[]>(items);

  useEffect(() => {
    itemsRef.current = items;
    try {
      localStorage.setItem('grace_cart', JSON.stringify(items));
    } catch (e) {
      console.warn('LocalStorage save failed', e);
    }
  }, [items]);

  // Merge guest localStorage cart into server account cart when user signs in
  useEffect(() => {
    const token = localStorage.getItem('grace_auth_token');
    if (!user || !token) {
      mergedForUserRef.current = null;
      return;
    }
    if (mergedForUserRef.current === user.uid) return;
    mergedForUserRef.current = user.uid;

    const guestPayload = itemsRef.current.map((it) => ({
      product_id: it.product.id,
      quantity: it.quantity,
      selected_volume: it.selectedVolume,
    }));

    const syncCall =
      guestPayload.length > 0 ? api.cart.merge(guestPayload) : api.cart.get();

    syncCall
      .then((res) => {
        if (Array.isArray(res?.items)) {
          setItems(res.items);
        }
      })
      .catch(() => {
        // Keep local guest cart intact if server sync is temporarily unavailable
      });
  }, [user]);

  const syncServerCart = (nextItems: CartItem[]) => {
    if (!user || !localStorage.getItem('grace_auth_token')) return;
    api.cart
      .replace(
        nextItems.map((it) => ({
          product_id: it.product.id,
          quantity: it.quantity,
          selected_volume: it.selectedVolume,
        }))
      )
      .catch(() => {});
  };

  const showToast = (msg: string) => {
    setNotificationMessage(msg);
    setTimeout(() => {
      setNotificationMessage((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  const addToCart = (product: Product, quantity: number = 1, selectedVolume?: string) => {
    const resolvedVolume = selectedVolume || product.volume;
    const matchedVariant = product.variants?.find(
      (v) => v.label.trim().toLowerCase() === resolvedVolume.trim().toLowerCase()
    );
    const effectivePrice = matchedVariant ? matchedVariant.price : product.price;
    const maxStock = matchedVariant ? matchedVariant.stockCount : (product.stockCount ?? 50);

    if (product.inStock === false || maxStock <= 0) {
      showToast(`"${product.name}" is currently out of stock.`);
      return;
    }

    const cartProduct: Product = {
      ...product,
      price: effectivePrice,
      volume: resolvedVolume,
      stockCount: maxStock,
    };

    let cappedNotice = false;
    setItems((prevItems) => {
      const existingIndex = prevItems.findIndex(
        (item) =>
          item.product.id === product.id &&
          (item.selectedVolume || item.product.volume) === resolvedVolume
      );
      let updated: CartItem[];
      if (existingIndex > -1) {
        updated = [...prevItems];
        const nextQty = Math.min(maxStock, updated[existingIndex].quantity + quantity);
        if (nextQty < updated[existingIndex].quantity + quantity) cappedNotice = true;
        updated[existingIndex] = {
          ...updated[existingIndex],
          product: cartProduct,
          quantity: nextQty,
        };
      } else {
        const nextQty = Math.min(maxStock, Math.max(1, quantity));
        if (nextQty < quantity) cappedNotice = true;
        updated = [...prevItems, { product: cartProduct, quantity: nextQty, selectedVolume: resolvedVolume }];
      }
      syncServerCart(updated);
      return updated;
    });

    setLastAddedItem(cartProduct);
    showToast(
      cappedNotice
        ? `Added maximum available stock (${maxStock}) for "${product.name}".`
        : `Added "${product.name}" to your bag.`
    );
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string, selectedVolume?: string) => {
    setItems((prev) => {
      const next = prev.filter((item) =>
        selectedVolume
          ? !(item.product.id === productId && (item.selectedVolume || item.product.volume) === selectedVolume)
          : item.product.id !== productId
      );
      syncServerCart(next);
      return next;
    });
  };

  const updateQuantity = (productId: string, quantity: number, selectedVolume?: string) => {
    if (quantity <= 0) {
      removeFromCart(productId, selectedVolume);
      return;
    }
    setItems((prev) => {
      const next = prev.map((item) => {
        const matches = selectedVolume
          ? item.product.id === productId && (item.selectedVolume || item.product.volume) === selectedVolume
          : item.product.id === productId;
        if (!matches) return item;
        const maxStock = item.product.stockCount ?? 50;
        if (item.product.inStock === false || maxStock <= 0) return item;
        return { ...item, quantity: Math.min(maxStock, quantity) };
      });
      syncServerCart(next);
      return next;
    });
  };

  const clearCart = () => {
    setItems([]);
    if (user && localStorage.getItem('grace_auth_token')) {
      api.cart.clear().catch(() => {});
    }
  };

  const dismissNotification = () => {
    setNotificationMessage(null);
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
        amountToFreeShipping,
        isCartOpen,
        setIsCartOpen,
        lastAddedItem,
        notificationMessage,
        dismissNotification,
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
