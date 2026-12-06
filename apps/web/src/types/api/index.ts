export interface ProductTypeEntity {
  id: string;
  name: string;
  isCustomizable: boolean;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface StoreContactSettings {
  whatsapp?: string;
  whatsappMessage?: string;
  instagram?: string;
  paymentMethods?: string[];
}

export interface StoreShippingSettings {
  localPrefix?: string;
  localRate?: number;
  standardRate?: number;
  regions?: string;
}

export interface StoreThemeSettings {
  logoUrl?: string;
  heroImageUrl?: string;
}

export interface StoreProfileSettings {
  bio?: string;
  location?: string;
}

export interface StoreSettings {
  contact?: StoreContactSettings;
  shipping?: StoreShippingSettings;
  theme?: StoreThemeSettings;
  profile?: StoreProfileSettings;
}

export type ProductAttributeFieldType =
  | 'text'
  | 'number'
  | 'boolean'
  | 'color_list'
  | 'select';

export interface ProductAttribute {
  fieldId?: string | null;
  type?: ProductAttributeFieldType | 'legacy';
  label: string;
  value: string | number | boolean | string[];
}

export interface ProductAttributeField {
  id: string;
  name: string;
  type: ProductAttributeFieldType;
  options: string[];
  active: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductOffer {
  id: string;
  name: string;
  discountPercent: number;
  startsAt: string | null;
  endsAt: string | null;
}

export interface Product {
  id: string;
  name: string;
  value: number;
  productType: ProductTypeEntity;
  customizableSlots?: number | null;
  product_imgs: string[];
  freight: boolean;
  active: boolean;
  description?: string | null;
  attributes?: ProductAttribute[];
  offer?: ProductOffer;
  discountedValue?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Offer {
  id: string;
  name: string;
  discountPercent: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  products?: Product[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateOfferPayload {
  name: string;
  discountPercent: number;
  startsAt?: string | null;
  endsAt?: string | null;
  active?: boolean;
  productIds: string[];
}

export interface UpdateOfferPayload {
  name?: string;
  discountPercent?: number;
  startsAt?: string | null;
  endsAt?: string | null;
  active?: boolean;
  productIds?: string[];
}

export interface Store {
  id: string;
  name: string;
  brand_url: string;
  sales: number;
  settings: StoreSettings;
  products?: Product[];
  keepers?: User[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Role {
  id: number;
  name: string;
  created_at?: string;
  updated_at?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  cellphone?: string;
  avatar_url?: string;
  roles?: Role[];
  mustChangePassword?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PaginationMeta {
  totalItems: number;
  itemCount: number;
  itemsPerPage: number;
  totalPages: number;
  currentPage: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface LoginResponse {
  token: string;
  userData: {
    id: string;
    email: string;
    roles: string[] | Role[];
    name?: string;
    mustChangePassword?: boolean;
  };
}

export interface ChangePasswordPayload {
  currentPassword?: string;
  password: string;
}

export interface UpdateStorePayload {
  name?: string;
  brand_url?: string;
  sales?: number;
  settings?: Partial<StoreSettings>;
}

export interface CreateProductPayload {
  name: string;
  value: number;
  productTypeId: string;
  customizableSlots?: number;
  product_imgs?: string[];
  freight?: boolean;
  active?: boolean;
  description?: string | null;
  attributes?: ProductAttribute[];
}

export interface UpdateProductPayload {
  name?: string;
  value?: number;
  productTypeId?: string;
  customizableSlots?: number;
  product_imgs?: string[];
  freight?: boolean;
  active?: boolean;
  description?: string | null;
  attributes?: ProductAttribute[];
}

export interface CreateProductTypePayload {
  name: string;
  isCustomizable?: boolean;
  active?: boolean;
}

export interface UpdateProductTypePayload {
  name?: string;
  isCustomizable?: boolean;
  active?: boolean;
}

export interface CreateProductAttributeFieldPayload {
  name: string;
  type: ProductAttributeFieldType;
  options?: string[];
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateProductAttributeFieldPayload {
  name?: string;
  type?: ProductAttributeFieldType;
  options?: string[];
  active?: boolean;
  sortOrder?: number;
}

export interface CreateUserPayload {
  name: string;
  email: string;
  roles: string[];
  avatar_url?: string;
}

export interface UpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  avatar_url?: string;
  roles?: string[];
}

export interface CreateRolePayload {
  name: string;
}

export interface UpdateRolePayload {
  name?: string;
}

export interface AssignKeepersPayload {
  keeperIds: string[];
}

export interface PublicProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  productTypeId?: string;
  minValue?: number;
  maxValue?: number;
  freight?: boolean;
}

export type OrderStatus = 'pending' | 'shipped' | 'completed' | 'cancelled';
export type FreightType = 'local' | 'standard' | 'free';
export type FulfillmentMode = 'delivery' | 'pickup';

export interface OrderItem {
  id: string;
  quantity: number;
  unitValue: number;
  originalUnitValue?: number;
  discountPercent?: number | null;
  offerName?: string | null;
  freight: boolean;
  customization?: { imageUrls: string[] } | null;
  product?: Product;
}

export interface Order {
  id: string;
  status: OrderStatus;
  fulfillmentMode?: FulfillmentMode | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  cep: string;
  paymentMethod: string;
  freightAmount: number;
  freightType: FreightType;
  subtotal: number;
  discountAmount?: number;
  total: number;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderSummary {
  pendingCount: number;
  completedCount: number;
  cancelledCount: number;
  revenue: number;
  averageTicket: number;
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  cep: string;
  paymentMethod: string;
  items: {
    productId: string;
    quantity: number;
    customization?: { imageUrls: string[] };
  }[];
}

export interface UpdateOrderStatusPayload {
  status: OrderStatus;
  fulfillmentMode?: FulfillmentMode;
}

export interface NotifyOrderPayload {
  message?: string;
}

export const DEFAULT_PAYMENT_METHODS = ['Pix', 'Dinheiro', 'Cartão'];

