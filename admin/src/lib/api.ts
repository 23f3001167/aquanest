export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");

export type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  dealerStatus: string;
  businessName?: string;
  city?: string;
  gstin?: string;
  phone?: string;
  referralCode?: string;
  createdAt?: string;
  orders?: number;
  lifetimeValue?: number;
  spend?: number;
};

export type OrderItem = { productId: string; name: string; qty: number; unitPrice: number; lineTotal: number; subtitle?: string; photo?: string };
export type Address = { label?: string; line1: string; line2?: string; city: string; state: string; pincode: string; phone: string };
export type Order = {
  id: string;
  number: string;
  user_id: string;
  customer?: string;
  email?: string;
  customer_role?: string;
  status: "placed" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  payment_method: string;
  payment_status: string;
  address: Address;
  items: OrderItem[];
  note?: string;
  created_at: string;
};

export type ServiceRequest = {
  id: string;
  kind: string;
  issue: string;
  status: string;
  technician?: string | null;
  preferred_date?: string;
  slot?: string;
  address?: Address | null;
  customer: string;
  email: string;
  phone?: string;
  productName?: string | null;
  created_at: string;
};

export type Overview = {
  revenue: number;
  counts: {
    orders: number;
    pendingOrders: number;
    customers: number;
    dealers: number;
    pendingDealers: number;
    openService: number;
  };
  recent: { id: string; number: string; total: number; status: string; payment_method: string; created_at: string; customer: string }[];
  series: { day: string; revenue: number; orders: number }[];
  top: { name: string; units: number }[];
  lowStock: { id: string; name: string; stock: number }[];
};

export type Message = {
  id: string;
  channel: "email" | "sms";
  to_address: string;
  subject?: string;
  body: string;
  provider: string;
  status: string;
  error?: string;
  created_at: string;
};

const TOKEN_KEY = "aquanest.admin.token";
const USER_KEY = "aquanest.admin.user";

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (token: string, user: User) => {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  user: (): User | null => {
    if (typeof window === "undefined") return null;
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || "null");
    } catch {
      return null;
    }
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export class ApiError extends Error {}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get();
  const res = await fetch(`${API_BASE}/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init.headers || {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    if (res.status === 401 && typeof window !== "undefined") {
      tokenStore.clear();
      if (!window.location.pathname.startsWith("/login")) window.location.href = "/login";
    }
    throw new ApiError(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function login(email: string, password: string) {
  const data = await request<{ token: string; user: User }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (data.user.role !== "admin") throw new ApiError("This account does not have admin access.");
  tokenStore.set(data.token, data.user);
  return data.user;
}

export const money = (value: number) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
