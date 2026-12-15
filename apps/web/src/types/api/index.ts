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
  quoteOnDemand?: boolean;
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
  highlight?: boolean;
}

export interface ProductPriceTier {
  id?: string;
  quantity: number;
  totalPrice: number;
  label?: string | null;
}

export interface ProductAttributeField {
  id: string;
  name: string;
  type: ProductAttributeFieldType;
  options: string[];
  active: boolean;
  highlight: boolean;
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

export interface ProductQuantityRange {
  id?: string;
  minQuantity: number;
  maxQuantity?: number | null;
  unitPrice: number;
}

export type ProductPricingMode = 'unit' | 'packages' | 'ranges';

export interface Product {
  id: string;
  name: string;
  /** Preço da unidade avulsa. `null` = vendido somente em pacotes promocionais. */
  value: number | null;
  productType: ProductTypeEntity;
  product_imgs: string[];
  freight: boolean;
  active: boolean;
  description?: string | null;
  attributes?: ProductAttribute[];
  priceTiers?: ProductPriceTier[];
  quantityRanges?: ProductQuantityRange[];
  pricingMode?: ProductPricingMode;
  unitsPerItem?: number | null;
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
  value?: number | null;
  productTypeId: string;
  product_imgs?: string[];
  freight?: boolean;
  active?: boolean;
  description?: string | null;
  attributes?: ProductAttribute[];
  priceTiers?: ProductPriceTier[];
  quantityRanges?: ProductQuantityRange[];
  pricingMode?: ProductPricingMode;
  unitsPerItem?: number | null;
}

export interface UpdateProductPayload {
  name?: string;
  value?: number | null;
  productTypeId?: string;
  product_imgs?: string[];
  freight?: boolean;
  active?: boolean;
  description?: string | null;
  attributes?: ProductAttribute[];
  priceTiers?: ProductPriceTier[];
  quantityRanges?: ProductQuantityRange[];
  pricingMode?: ProductPricingMode;
  unitsPerItem?: number | null;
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
  highlight?: boolean;
  sortOrder?: number;
}

export interface UpdateProductAttributeFieldPayload {
  name?: string;
  type?: ProductAttributeFieldType;
  options?: string[];
  active?: boolean;
  highlight?: boolean;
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

export type OrderStatus =
  | 'pending'
  | 'in_production'
  | 'shipped'
  | 'completed'
  | 'cancelled';
export type FreightType = 'local' | 'standard' | 'free' | 'quote';
export type FulfillmentMode = 'delivery' | 'pickup';

export interface OrderItem {
  id: string;
  quantity: number;
  packageQuantity?: number;
  packageCount?: number;
  looseQuantity?: number;
  packageLabel?: string | null;
  unitValue: number;
  originalUnitValue?: number;
  lineTotal?: number;
  originalLineTotal?: number;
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
  inProductionCount: number;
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
    priceTierId?: string | null;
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


export interface NotificationEntity {
  id: string;
  title: string;
  body: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationFeedItem extends NotificationEntity {
  read: boolean;
}

export interface NotificationFeedResponse {
  items: NotificationFeedItem[];
  unreadCount: number;
}

export interface CreateNotificationPayload {
  title: string;
  body: string;
  active?: boolean;
}

export type UpdateNotificationPayload = Partial<CreateNotificationPayload>;

export type EmailLogStatus = 'sent' | 'fallback' | 'failed' | 'skipped';

export interface EmailTemplateVariable {
  key: string;
  label: string;
  example: string;
}

export interface EmailTemplateSummary {
  id: string;
  key: string;
  name: string;
  description: string;
  subject: string;
  active: boolean;
  variables: EmailTemplateVariable[];
  createdAt: string;
  updatedAt: string;
}

export interface EmailTemplate extends EmailTemplateSummary {
  body: string;
}

export interface UpdateEmailTemplatePayload {
  name?: string;
  description?: string;
  subject?: string;
  body?: string;
  active?: boolean;
}

export interface EmailTemplatePreview {
  subject: string;
  html: string;
}

export interface EmailTemplatePreviewPayload {
  vars?: Record<string, string>;
  subject?: string;
  body?: string;
}

export interface SendTestEmailPayload {
  to: string;
  vars?: Record<string, string>;
}

export interface SendTestEmailResponse {
  skipped: boolean;
  subject: string;
  status: EmailLogStatus;
  previewUrl: string | null;
}

export interface EmailLog {
  id: string;
  recipient: string;
  subject: string;
  templateKey: string | null;
  status: EmailLogStatus;
  driver: string;
  error: string | null;
  previewUrl: string | null;
  orderId: string | null;
  isTest: boolean;
  createdAt: string;
}

export interface EmailLogDetail extends EmailLog {
  html: string | null;
}

export interface EmailLogsSummary {
  total: number;
  last24h: number;
  sent: number;
  fallback: number;
  failed: number;
  skipped: number;
}

export interface EmailLogFilters {
  page?: number;
  limit?: number;
  status?: EmailLogStatus | '';
  templateKey?: string;
  search?: string;
}

