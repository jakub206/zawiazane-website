export interface Product {
  id: number;
  name: string;
  price: number;
  quantity: number;
  description: string;
  imageUrl: string;
}

export interface AdminProduct extends Product {
  isActive: boolean;
}

export type CartItem = Product;

export interface AuthUser {
  id: number;
  name: string;
  surname: string;
  email: string;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
}

export interface CheckoutDetails {
  name: string;
  surname: string;
  email: string;
  phone: string;
  deliveryMethod: "HOME_DELIVERY" | "PARCEL_LOCKER";
  street: string;
  postalCode: string;
  city: string;
  parcelLockerCode: string;
}

export interface UserOrder {
  id: number;
  amount: number;
  status: string;
  deliveryMethod: "HOME_DELIVERY" | "PARCEL_LOCKER";
  shippingStreet: string | null;
  shippingPostalCode: string | null;
  shippingCity: string | null;
  parcelLockerCode: string | null;
  items: Array<{
    id: number;
    quantity: number;
    price: number;
    product: {
      name: string;
    };
  }>;
}

export interface AdminOrder extends Omit<UserOrder, "items"> {
  customerName: string | null;
  customerSurname: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  user: {
    id: number;
    name: string;
    surname: string;
    email: string;
  } | null;
  items: Array<{
    id: number;
    productId: number;
    quantity: number;
    price: number;
    product: {
      id: number;
      name: string;
      price: number;
      quantity: number;
    };
  }>;
}

export interface UpdateProfileInput {
  email?: string;
  name?: string;
  surname?: string;
  phone?: string;
  currentPassword?: string;
  newPassword?: string;
}