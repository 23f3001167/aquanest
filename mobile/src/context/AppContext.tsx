import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../lib/api';
import { getPalette, Palette } from '../theme';
import { Address, AppNotification, CartLine, Product, User } from '../types';

type Toast = { id: number; message: string; tone: 'default' | 'success' | 'error' };

type AppState = {
  ready: boolean;
  token: string | null;
  user: User | null;
  theme: Palette;
  mode: 'light' | 'dark';
  toggleTheme: () => void;
  cart: CartLine[];
  cartCount: number;
  subtotal: number;
  shipping: number;
  referral: string;
  applyReferral: (code: string) => void;
  discount: number;
  total: number;
  addToCart: (product: Product, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (input: Record<string, unknown>) => Promise<User>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
  addresses: Address[];
  saveAddress: (address: Address) => void;
  notifications: AppNotification[];
  unread: number;
  refreshNotifications: () => Promise<void>;
  markAllRead: () => Promise<void>;
  toast: (message: string, tone?: Toast['tone']) => void;
  toasts: Toast[];
  dismissToast: (id: number) => void;
};

const AppContext = createContext<AppState | null>(null);

const STORAGE = {
  token: 'aquanest.token',
  cart: 'aquanest.cart',
  theme: 'aquanest.theme',
  addresses: 'aquanest.addresses',
  referral: 'aquanest.referral',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [referral, setReferral] = useState('');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const theme = useMemo(() => getPalette(mode), [mode]);

  const toast = useCallback((message: string, tone: Toast['tone'] = 'default') => {
    toastId.current += 1;
    const id = toastId.current;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2800);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedCart, storedTheme, storedAddresses, storedReferral] = await Promise.all([
          AsyncStorage.getItem(STORAGE.token),
          AsyncStorage.getItem(STORAGE.cart),
          AsyncStorage.getItem(STORAGE.theme),
          AsyncStorage.getItem(STORAGE.addresses),
          AsyncStorage.getItem(STORAGE.referral),
        ]);
        if (storedTheme === 'dark' || storedTheme === 'light') setMode(storedTheme);
        if (storedCart) setCart(JSON.parse(storedCart));
        if (storedAddresses) setAddresses(JSON.parse(storedAddresses));
        if (storedReferral) setReferral(storedReferral);
        if (storedToken) {
          setToken(storedToken);
          try {
            const me = await api<{ user: User }>('/auth/me', { token: storedToken });
            setUser(me.user);
          } catch {
            await AsyncStorage.removeItem(STORAGE.token);
            setToken(null);
          }
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE.cart, JSON.stringify(cart)).catch(() => {});
  }, [cart, ready]);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE.theme, mode).catch(() => {});
  }, [mode, ready]);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(STORAGE.addresses, JSON.stringify(addresses)).catch(() => {});
  }, [addresses, ready]);

  const toggleTheme = useCallback(() => setMode((m) => (m === 'light' ? 'dark' : 'light')), []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const me = await api<{ user: User }>('/auth/me', { token });
      setUser(me.user);
    } catch {
      /* keep the cached profile */
    }
  }, [token]);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setToken(data.token);
    setUser(data.user);
    await AsyncStorage.setItem(STORAGE.token, data.token);
    // Wholesale prices differ by role, so re-price anything already in the cart.
    try {
      const catalog = await api<{ products: Product[] }>('/catalog', { token: data.token });
      const byId = new Map(catalog.products.map((p) => [p.id, p]));
      setCart((prev) =>
        prev
          .map((line) => {
            const fresh = byId.get(line.product.id);
            return fresh ? { ...line, product: fresh } : null;
          })
          .filter(Boolean) as CartLine[],
      );
    } catch {
      /* keep cached prices */
    }
    return data.user;
  }, []);

  const signUp = useCallback(async (input: Record<string, unknown>) => {
    const data = await api<{ token: string; user: User }>('/auth/register', { method: 'POST', body: input });
    setToken(data.token);
    setUser(data.user);
    await AsyncStorage.setItem(STORAGE.token, data.token);
    return data.user;
  }, []);

  const signOut = useCallback(async () => {
    setToken(null);
    setUser(null);
    setCart([]);
    setReferral('');
    setNotifications([]);
    await AsyncStorage.multiRemove([STORAGE.token, STORAGE.cart, STORAGE.referral]);
  }, []);

  const addToCart = useCallback(
    (product: Product, qty = 1) => {
      setCart((prev) => {
        const existing = prev.find((l) => l.product.id === product.id);
        if (existing) {
          return prev.map((l) =>
            l.product.id === product.id ? { ...l, qty: Math.min(l.qty + qty, product.stock) } : l,
          );
        }
        return [...prev, { product, qty }];
      });
    },
    [],
  );

  const setQty = useCallback((productId: string, qty: number) => {
    setCart((prev) =>
      prev
        .map((l) => (l.product.id === productId ? { ...l, qty: Math.max(0, Math.min(qty, l.product.stock)) } : l))
        .filter((l) => l.qty > 0),
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((l) => l.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const subtotal = useMemo(
    () => cart.reduce((sum, line) => sum + line.product.price * line.qty, 0),
    [cart],
  );
  const discount = useMemo(() => (referral ? Math.min(Math.round(subtotal * 0.05), 750) : 0), [referral, subtotal]);
  const shipping = useMemo(() => {
    if (!cart.length) return 0;
    const freeAt = user?.role === 'dealer' ? 25000 : 4999;
    return subtotal - discount >= freeAt ? 0 : user?.role === 'dealer' ? 299 : 149;
  }, [cart.length, subtotal, discount, user?.role]);
  const total = Math.max(0, subtotal - discount + shipping);
  const cartCount = useMemo(() => cart.reduce((n, l) => n + l.qty, 0), [cart]);

  const applyReferral = useCallback((code: string) => {
    const clean = code.trim().toUpperCase();
    setReferral(clean);
    AsyncStorage.setItem(STORAGE.referral, clean).catch(() => {});
  }, []);

  const saveAddress = useCallback((address: Address) => {
    setAddresses((prev) => [address, ...prev.filter((a) => a.line1 !== address.line1)].slice(0, 5));
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!token) {
      setNotifications([]);
      return;
    }
    try {
      const data = await api<{ notifications: AppNotification[] }>('/notifications', { token });
      setNotifications(data.notifications);
    } catch {
      /* silent */
    }
  }, [token]);

  const markAllRead = useCallback(async () => {
    if (!token) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, read: 1 })));
    try {
      await api('/notifications/read-all', { method: 'POST', token });
    } catch {
      /* silent */
    }
  }, [token]);

  useEffect(() => {
    if (token) refreshNotifications();
  }, [token, refreshNotifications]);

  const unread = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const value: AppState = {
    ready, token, user, theme, mode, toggleTheme,
    cart, cartCount, subtotal, shipping, referral, applyReferral, discount, total,
    addToCart, setQty, removeFromCart, clearCart,
    signIn, signUp, signOut, refreshUser,
    addresses, saveAddress,
    notifications, unread, refreshNotifications, markAllRead,
    toast, toasts, dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
