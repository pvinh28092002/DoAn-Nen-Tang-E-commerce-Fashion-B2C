export type PaymentMethod = "COD" | "BANK_TRANSFER";
export type OrderStatus =
  | "PENDING"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";
export type PaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";

export interface UpdateOrderStatusInput {
  orderStatus?: OrderStatus;
  refundConfirmed?: boolean;
  paymentStatus?: PaymentStatus;
}

export interface AdminOrdersQuery {
  page: number;
  pageSize: number;
  search?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface DeliveryAddress {
  recipient: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  ward: string;
}

export interface SavedAddress extends DeliveryAddress {
  id: string;
  isDefault: boolean;
}

export type CheckoutRequest =
  | {
      paymentMethod: PaymentMethod;
      addressId: string;
    }
  | {
      paymentMethod: PaymentMethod;
      address: DeliveryAddress;
      saveAddress?: boolean;
    };

export interface CheckoutFormData {
  addressId?: string;
  address?: DeliveryAddress;
  paymentMethod: PaymentMethod;
  saveAddress?: boolean;
}

export interface OrderItem {
  id: string;
  variantId: string;
  variantImage?: string | null;
  productImage?: string | null;
  variant?: { images: string[]; product: { variants: { images: string[] }[] } };
  productName: string;
  size: string;
  color: string;
  sku: string;
  price: string;
  quantity: number;
}

export interface Order {
  id: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  totalAmount: string;
  recipient: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  ward: string;
  items: OrderItem[];
  payment: {
    attempts?: { status: string }[];
    method: PaymentMethod;
    status: PaymentStatus;
  } | null;
  createdAt: string;
  reservationUntil?: string | null;
}

export interface BankPayment {
  amount: number;
  status: "READY" | "PENDING" | "PROCESSING" | "EXPIRED" | "FAILED" | "CLOSED" | "COMPLETED";
  reservationUntil?: string | null;
  linkId?: string;
  accountNumber?: string | null;
  description?: string | null;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}
