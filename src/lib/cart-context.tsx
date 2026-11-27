"use client";
import {
  createContext,
  useContext,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";
import type { Product } from "./data";

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
  selectedSize?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  totalItems: number;
  totalPrice: number;
  clearCart: () => void;
  isReady: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const CART_STORAGE_KEY = "simplyvictoria-cart";
const EMPTY_CART_SNAPSHOT = "[]";
const cartListeners = new Set<() => void>();
let memoryCartSnapshot = EMPTY_CART_SNAPSHOT;
let cartStorageUnavailable = false;

function isCartItem(value: unknown): value is CartItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<CartItem>;
  const product = item.product as Partial<Product> | undefined;
  return (
    Number.isInteger(item.quantity) &&
    Number(item.quantity) > 0 &&
    Boolean(product) &&
    typeof product?.id === "string" &&
    typeof product.name === "string" &&
    typeof product.price === "number" &&
    typeof product.image === "string" &&
    typeof product.category === "string" &&
    typeof product.description === "string" &&
    Array.isArray(product.colors) &&
    Array.isArray(product.sizes) &&
    Array.isArray(product.occasion) &&
    typeof product.rating === "number" &&
    (item.selectedColor === undefined || typeof item.selectedColor === "string") &&
    (item.selectedSize === undefined || typeof item.selectedSize === "string")
  );
}

function getCartSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  if (cartStorageUnavailable) return memoryCartSnapshot;

  try {
    return window.localStorage.getItem(CART_STORAGE_KEY) ?? EMPTY_CART_SNAPSHOT;
  } catch (error) {
    cartStorageUnavailable = true;
    console.error("Unable to read the saved cart from this browser.", error);
    return memoryCartSnapshot;
  }
}

function getServerCartSnapshot() {
  return null;
}

function subscribeToCart(listener: () => void) {
  cartListeners.add(listener);
  const handleStorage = () => listener();
  window.addEventListener("storage", handleStorage);
  return () => {
    cartListeners.delete(listener);
    window.removeEventListener("storage", handleStorage);
  };
}

function parseCartSnapshot(snapshot: string | null): CartItem[] {
  if (!snapshot) return [];
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (Array.isArray(parsed) && parsed.every(isCartItem)) return parsed;
    console.error("Saved cart data is invalid and has been discarded.");
  } catch (error) {
    console.error("Unable to restore the saved cart.", error);
  }
  return [];
}

function writeCart(items: CartItem[]) {
  memoryCartSnapshot = JSON.stringify(items);
  if (!cartStorageUnavailable) {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, memoryCartSnapshot);
    } catch (error) {
      cartStorageUnavailable = true;
      console.error("Unable to save the cart in this browser.", error);
    }
  }
  cartListeners.forEach((listener) => listener());
}

function updateCartItems(updater: (items: CartItem[]) => CartItem[]) {
  writeCart(updater(parseCartSnapshot(getCartSnapshot())));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    getServerCartSnapshot
  );
  const items = useMemo(() => parseCartSnapshot(snapshot), [snapshot]);
  const isReady = snapshot !== null;

  const addItem = useCallback((newItem: CartItem) => {
    updateCartItems((prev) => {
      const existing = prev.find(
        (i) =>
          i.product.id === newItem.product.id &&
          i.selectedColor === newItem.selectedColor &&
          i.selectedSize === newItem.selectedSize
      );
      if (existing) {
        return prev.map((i) =>
          i === existing ? { ...i, quantity: i.quantity + newItem.quantity } : i
        );
      }
      return [...prev, newItem];
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    updateCartItems((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity < 1) return;
    updateCartItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity } : i))
    );
  }, []);

  const clearCart = useCallback(() => writeCart([]), []);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{ items, addItem, removeItem, updateQuantity, totalItems, totalPrice, clearCart, isReady }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};