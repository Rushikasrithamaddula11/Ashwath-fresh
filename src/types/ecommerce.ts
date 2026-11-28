export type UserRole = 'customer' | 'admin' | 'delivery';

export type ProductUnit = 'Kg' | '500g' | '250g' | 'Dozen' | 'Piece' | 'Box' | 'Pack' | '250 grams';

export interface ProductVariant {
  unit: string;
  weight: string;
  originalPrice: number;
  price: number;
  stock?: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  originalPrice: number;
  price: number;
  discountPercent?: number;
  unit: string;
  weight: string;
  variants?: ProductVariant[];
  imageUrl: string;
  images?: string[];
  stock: number;
  featured: boolean;
  trending?: boolean;
  bestSeller?: boolean;
  active: boolean;
  rating?: number;
  reviewCount?: number;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  imageUrl?: string;
  description?: string;
  active: boolean;
  order: number;
}

export interface Address {
  id: string;
  label: string; // 'Home' | 'Work' | 'Other'
  fullName: string;
  phone: string;
  email?: string;
  houseNo: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  notes?: string;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  photoURL?: string;
  addresses?: Address[];
  wishlist?: string[];
  fcmTokens?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface CartItem {
  id: string;
  productId: string;
  slug?: string;
  name: string;
  price: number;
  originalPrice?: number;
  unit: string;
  weight?: string;
  imageUrl: string;
  category?: string;
  quantity: number;
}

export type CouponType = 'percentage' | 'fixed';

export interface Coupon {
  id: string;
  code: string;
  title: string;
  description?: string;
  type: CouponType;
  value: number;
  minCartValue: number;
  maxDiscount?: number;
  expiresAt: string;
  usageLimit?: number;
  usedCount: number;
  firstOrderOnly?: boolean;
  applicableCategories?: string[];
  applicableProductIds?: string[];
  active: boolean;
  createdAt?: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Payment Processing'
  | 'Confirmed'
  | 'Accepted'
  | 'Preparing'
  | 'Packed'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Refund Initiated'
  | 'Refunded';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refund Initiated' | 'Refunded';

export type PaymentMethod = 'RAZORPAY' | 'UPI' | 'CARD' | 'NETBANKING' | 'COD';

export interface OrderTimelineEntry {
  status: OrderStatus;
  timestamp: string;
  note?: string;
  actor?: string;
}

export interface Order {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  phone: string;
  email?: string;
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string | null;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  transactionId?: string;
  orderStatus: OrderStatus;
  deliveryAddress: Address;
  deliveryPartnerId?: string | null;
  deliveryPartnerName?: string | null;
  deliveryPartnerPhone?: string | null;
  estimatedDeliveryMinutes?: number;
  timeline?: OrderTimelineEntry[];
  cancellationReason?: string;
  refundId?: string;
  refundAmount?: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  customerId: string;
  customerName?: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  transactionId?: string;
  refundId?: string;
  errorDescription?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryPartner {
  id: string;
  uid?: string;
  name: string;
  phone: string;
  email: string;
  vehicleType: string;
  vehicleNumber: string;
  active: boolean;
  available: boolean;
  currentOrderId?: string | null;
  totalDeliveries: number;
  rating: number;
  createdAt: string;
}

export interface LiveLocation {
  orderId: string;
  partnerId: string;
  partnerName?: string;
  lat: number;
  lng: number;
  heading?: number | null;
  speed?: number | null;
  accuracy?: number | null;
  active: boolean;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'payment' | 'delivery' | 'promo';
  orderId?: string;
  read: boolean;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  title?: string;
  comment: string;
  verifiedPurchase?: boolean;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  businessTitle: string;
  phone: string;
  email: string;
  minimumOrder: number;
  deliveryCharge: number;
  freeDeliveryMinAmount: number;
  paymentMethod: string;
  codEnabled: boolean;
  razorpayEnabled: boolean;
  serviceablePincodes: string[];
  storeLat: number;
  storeLng: number;
  address: {
    plot: string;
    hNo: string;
    roadNo: string;
    area: string;
    city: string;
    pincode: string;
    state: string;
    originLocation: string;
    fullAddress: string;
  };
  logoUrl: string;
  bannerMessage: string;
}
