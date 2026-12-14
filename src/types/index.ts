export type CategoryName =
  | 'Silk Sarees'
  | 'Cotton Sarees'
  | 'Designer Sarees'
  | 'Kurtis'
  | 'Anarkali Dresses'
  | 'Lehengas'
  | 'Party Wear Gowns'
  | 'Salwar Suits'
  | 'Co-ord Sets'
  | 'Designer Blouses';

export interface ProductColorOption {
  name: string;
  hex: string;
}

export interface Product {
  id: string; // UUID or deterministic ID
  productCode: string; // e.g., KIYO-SS-001
  name: string;
  slug: string;
  category: CategoryName;
  fabric: string;
  price: number; // INR
  sizes: string[];
  colors: ProductColorOption[];
  description: string;
  image: string;
  images: string[];
  stock: number;
  lowStockThreshold: number;
  isTrending: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isActive: boolean;
  createdAt?: string;
}

export interface CategoryInfo {
  name: CategoryName;
  slug: string;
  description: string;
  tagline: string;
  coverImage: string;
}

export interface CartItem {
  key: string; // `${product.id}__${selectedSize}__${selectedColor}`
  productId: string;
  productCode: string;
  name: string;
  category: CategoryName;
  fabric: string;
  price: number;
  image: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  maxStock: number;
}

export interface ShippingAddress {
  id?: string;
  label?: string;
  fullName: string;
  mobile: string;
  email: string;
  houseAddress: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault?: boolean;
}

export type PaymentMethod = 'razorpay' | 'cod';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItemRecord {
  id?: string;
  productId: string;
  productCode: string;
  productName: string;
  productImage: string;
  fabric: string;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
  unitPriceInr: number;
  lineTotalInr: number;
}

export interface OrderStatusEvent {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId?: string | null;
  customerName: string;
  customerMobile: string;
  customerEmail: string;
  shippingAddress: ShippingAddress;
  items: OrderItemRecord[];
  subtotalInr: number;
  shippingFeeInr: number;
  totalInr: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  statusHistory: OrderStatusEvent[];
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  isDemoOrder?: boolean;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  createdAt?: string;
}

export interface SiteSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroTagline: string;
  heroSubtitle: string;
  heroVideoUrl: string;
  announcementText: string;
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  boutiqueAddress: string;
  instagramUrl: string;
  shippingFeeInr: number;
  freeShippingThresholdInr: number;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
