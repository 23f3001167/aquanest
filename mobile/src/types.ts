export type Role = 'customer' | 'dealer' | 'admin';

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  dealerStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'suspended';
  businessName?: string | null;
  gstin?: string | null;
  city?: string | null;
  referralCode?: string;
  createdAt?: string;
};

export type Category = {
  id: string;
  name: string;
  tagline: string;
  photo: string;
};

export type Product = {
  id: string;
  name: string;
  subtitle: string;
  category: string;
  type: string;
  capacity?: string;
  badge?: string;
  brand: string;
  price: number;
  mrp: number;
  dealerPrice?: number;
  stock: number;
  rating: number;
  reviews: number;
  moq: number;
  warranty: string;
  description: string;
  highlights: string[];
  specs: [string, string][];
  photo: string;
};

export type CartLine = {
  product: Product;
  qty: number;
};

export type Address = {
  label?: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  lat?: number;
  lng?: number;
};

export type OrderItem = {
  productId: string;
  name: string;
  subtitle: string;
  photo: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
};

export type Order = {
  id: string;
  number: string;
  user_id: string;
  status: 'placed' | 'confirmed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  payment_method: 'cod' | 'razorpay';
  payment_status: 'pending' | 'paid' | 'due' | 'failed';
  address: Address;
  items: OrderItem[];
  note?: string;
  created_at: string;
  updated_at: string;
  events?: { status: string; note?: string; createdAt: string }[];
};

export type ServiceRequest = {
  id: string;
  kind: string;
  issue: string;
  preferred_date?: string;
  slot?: string;
  address?: Address | null;
  status: 'open' | 'scheduled' | 'in_progress' | 'resolved' | 'cancelled';
  technician?: string | null;
  created_at: string;
  productName?: string;
  product_id?: string;
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  kind: string;
  read: 0 | 1;
  created_at: string;
};
