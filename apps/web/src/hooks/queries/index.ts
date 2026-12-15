import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { storeService } from '@/services/store.service';
import { productService } from '@/services/product.service';
import { productTypeService } from '@/services/product-type.service';
import { productAttributeFieldService } from '@/services/product-attribute-field.service';
import { userService } from '@/services/user.service';
import { roleService } from '@/services/role.service';
import { authService } from '@/services/auth.service';
import { orderService } from '@/services/order.service';
import { offerService } from '@/services/offer.service';
import { notificationService } from '@/services/notification.service';
import { messagingService } from '@/services/messaging.service';
import { useAuthStore } from '@/store/use-auth-store';
import { env } from '@/constants/env';
import type {
  AssignKeepersPayload,
  CreateNotificationPayload,
  CreateOfferPayload,
  CreateOrderPayload,
  CreateProductAttributeFieldPayload,
  CreateProductPayload,
  CreateProductTypePayload,
  CreateRolePayload,
  CreateUserPayload,
  EmailLogFilters,
  EmailTemplatePreviewPayload,
  NotifyOrderPayload,
  PublicProductFilters,
  SendTestEmailPayload,
  UpdateEmailTemplatePayload,
  UpdateNotificationPayload,
  UpdateOfferPayload,
  UpdateOrderStatusPayload,
  UpdateProductAttributeFieldPayload,
  UpdateProductPayload,
  UpdateProductTypePayload,
  UpdateRolePayload,
  UpdateStorePayload,
  UpdateUserPayload,
} from '@/types/api';

export const queryKeys = {
  publicStore: (brand: string) => ['store', 'public', brand] as const,
  publicProducts: (brand: string, filters: PublicProductFilters) =>
    ['products', 'public', brand, filters] as const,
  publicProduct: (brand: string, id: string) =>
    ['products', 'public', brand, id] as const,
  store: ['store', 'canonical'] as const,
  products: ['products'] as const,
  product: (id: string) => ['products', 'detail', id] as const,
  productTypes: (page?: number) => ['product-types', page] as const,
  productTypesActive: ['product-types', 'active'] as const,
  productAttributeFields: (page?: number) =>
    ['product-attribute-fields', page] as const,
  productAttributeFieldsActive: ['product-attribute-fields', 'active'] as const,
  users: (page?: number, limit?: number) => ['users', page, limit] as const,
  roles: (page?: number) => ['roles', page] as const,
  me: ['auth', 'me'] as const,
  orders: (page?: number) => ['orders', page] as const,
  ordersSummary: ['orders', 'summary'] as const,
  order: (id: string) => ['orders', 'detail', id] as const,
  offers: (page?: number) => ['offers', page] as const,
  offer: (id: string) => ['offers', 'detail', id] as const,
  notifications: (page?: number) => ['notifications', page] as const,
  notification: (id: string) => ['notifications', 'detail', id] as const,
  notificationsFeed: ['notifications', 'feed'] as const,
  emailTemplates: ['messaging', 'templates'] as const,
  emailTemplate: (key: string) => ['messaging', 'templates', key] as const,
  emailTemplatePreview: (
    key: string,
    draft: EmailTemplatePreviewPayload,
  ) => ['messaging', 'templates', key, 'preview', draft] as const,
  emailLogs: (filters: EmailLogFilters) =>
    ['messaging', 'logs', filters] as const,
  emailLog: (id: string) => ['messaging', 'logs', 'detail', id] as const,
  emailLogsSummary: ['messaging', 'logs', 'summary'] as const,
};

export function usePublicStore(brandUrl = env.storeBrandUrl) {
  return useQuery({
    queryKey: queryKeys.publicStore(brandUrl),
    queryFn: () => storeService.getPublic(brandUrl),
    retry: false,
    staleTime: Infinity,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function useStore(enabled = true) {
  return useQuery({
    queryKey: queryKeys.store,
    queryFn: () => storeService.get(),
    enabled,
  });
}

export function useProducts() {
  return useQuery({
    queryKey: queryKeys.products,
    queryFn: () => productService.list(),
  });
}

export function useProduct(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.product(id),
    queryFn: () => productService.getById(id),
    enabled: Boolean(id) && enabled,
    staleTime: 0,
    refetchOnMount: 'always',
  });
}

export function usePublicProducts(
  filters: PublicProductFilters = {},
  brandUrl = env.storeBrandUrl,
) {
  return useQuery({
    queryKey: queryKeys.publicProducts(brandUrl, filters),
    queryFn: () => productService.listPublic(filters, brandUrl),
  });
}

export function usePublicProduct(id: string, brandUrl = env.storeBrandUrl) {
  return useQuery({
    queryKey: queryKeys.publicProduct(brandUrl, id),
    queryFn: () => productService.getPublicById(id, brandUrl),
    enabled: Boolean(id),
    retry: false,
  });
}

export function useProductTypes(page = 1) {
  return useQuery({
    queryKey: queryKeys.productTypes(page),
    queryFn: () => productTypeService.list(page),
  });
}

export function useActiveProductTypes(auth = true) {
  return useQuery({
    queryKey: [...queryKeys.productTypesActive, auth] as const,
    queryFn: () =>
      auth
        ? productTypeService.listActive()
        : productTypeService.listActivePublic(),
  });
}

export function useMe() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: [...queryKeys.me, userId] as const,
    queryFn: () => authService.me(),
    enabled: Boolean(userId),
  });
}

export function useUsers(page = 1, limit = 10) {
  return useQuery({
    queryKey: queryKeys.users(page, limit),
    queryFn: () => userService.list(page, limit),
  });
}

export function useRoles(page = 1) {
  return useQuery({
    queryKey: queryKeys.roles(page),
    queryFn: () => roleService.list(page),
  });
}

export function useUpdateStore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateStorePayload) => storeService.update(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.store });
      qc.removeQueries({ queryKey: ['store', 'public'] });
    },
  });
}

export function useAssignKeepers() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: AssignKeepersPayload) =>
      storeService.assignKeepers(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.store }),
  });
}

export function useRemoveKeeper() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => storeService.removeKeeper(userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.store }),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProductPayload) => productService.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.products }),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateProductPayload }) =>
      productService.update(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: queryKeys.products });
      qc.invalidateQueries({ queryKey: queryKeys.product(vars.id) });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productService.remove(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: queryKeys.products });
      qc.removeQueries({ queryKey: queryKeys.product(id) });
    },
  });
}

export function useOffers(page = 1) {
  return useQuery({
    queryKey: queryKeys.offers(page),
    queryFn: () => offerService.list(page),
  });
}

export function useOffer(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.offer(id),
    queryFn: () => offerService.get(id),
    enabled: Boolean(id) && enabled,
  });
}

function invalidateOfferCaches(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['offers'] });
  qc.invalidateQueries({ queryKey: ['products'] });
  qc.invalidateQueries({ queryKey: ['store'] });
}

export function useCreateOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOfferPayload) => offerService.create(payload),
    onSuccess: () => invalidateOfferCaches(qc),
  });
}

export function useUpdateOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateOfferPayload;
    }) => offerService.update(id, payload),
    onSuccess: (_data, vars) => {
      invalidateOfferCaches(qc);
      qc.invalidateQueries({ queryKey: queryKeys.offer(vars.id) });
    },
  });
}

export function useDeleteOffer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => offerService.remove(id),
    onSuccess: (_data, id) => {
      invalidateOfferCaches(qc);
      qc.removeQueries({ queryKey: queryKeys.offer(id) });
    },
  });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateUserPayload) => userService.updateMe(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.me }),
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateUserPayload) => userService.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
      userService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => userService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateRolePayload) => roleService.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateRolePayload }) =>
      roleService.update(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => roleService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['roles'] }),
  });
}

export function useCreateProductType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProductTypePayload) =>
      productTypeService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['product-types'] });
    },
  });
}

export function useUpdateProductType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateProductTypePayload;
    }) => productTypeService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['product-types'] });
    },
  });
}

export function useDeleteProductType() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productTypeService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['product-types'] });
    },
  });
}

export function useProductAttributeFields(page = 1) {
  return useQuery({
    queryKey: queryKeys.productAttributeFields(page),
    queryFn: () => productAttributeFieldService.list(page),
  });
}

export function useActiveProductAttributeFields() {
  return useQuery({
    queryKey: queryKeys.productAttributeFieldsActive,
    queryFn: () => productAttributeFieldService.listActive(),
  });
}

export function useCreateProductAttributeField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateProductAttributeFieldPayload) =>
      productAttributeFieldService.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['product-attribute-fields'] });
    },
  });
}

export function useUpdateProductAttributeField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateProductAttributeFieldPayload;
    }) => productAttributeFieldService.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['product-attribute-fields'] });
    },
  });
}

export function useDeleteProductAttributeField() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productAttributeFieldService.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['product-attribute-fields'] });
    },
  });
}

export function useCreateOrder() {
  return useMutation({
    mutationFn: (payload: CreateOrderPayload) =>
      orderService.createPublic(payload),
  });
}

export function useOrders(page = 1, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: queryKeys.orders(page),
    queryFn: () => orderService.list(page),
    refetchInterval: options?.refetchInterval,
  });
}

export function useOrder(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.order(id),
    queryFn: () => orderService.get(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useOrdersSummary(options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: queryKeys.ordersSummary,
    queryFn: () => orderService.summary(),
    refetchInterval: options?.refetchInterval,
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateOrderStatusPayload;
    }) => orderService.updateStatus(id, payload),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: queryKeys.order(vars.id) });
    },
  });
}

export function useNotifyOrderEmail() {
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload?: NotifyOrderPayload;
    }) => orderService.notifyEmail(id, payload),
  });
}

export function useNotifications(page = 1) {
  return useQuery({
    queryKey: queryKeys.notifications(page),
    queryFn: () => notificationService.list(page),
  });
}

export function useNotification(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.notification(id),
    queryFn: () => notificationService.get(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useNotificationsFeed(options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: queryKeys.notificationsFeed,
    queryFn: () => notificationService.feed(),
    refetchInterval: options?.refetchInterval,
  });
}

function invalidateNotificationCaches(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ['notifications'] });
}

export function useCreateNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateNotificationPayload) =>
      notificationService.create(payload),
    onSuccess: () => invalidateNotificationCaches(qc),
  });
}

export function useUpdateNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateNotificationPayload;
    }) => notificationService.update(id, payload),
    onSuccess: () => invalidateNotificationCaches(qc),
  });
}

export function useDeleteNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationService.remove(id),
    onSuccess: () => invalidateNotificationCaches(qc),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => notificationService.markRead(id),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.notificationsFeed }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => notificationService.markAllRead(),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.notificationsFeed }),
  });
}

export function useDeleteOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => orderService.remove(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: queryKeys.ordersSummary });
      qc.removeQueries({ queryKey: queryKeys.order(id) });
    },
  });
}

export function useEmailTemplates() {
  return useQuery({
    queryKey: queryKeys.emailTemplates,
    queryFn: () => messagingService.listTemplates(),
  });
}

export function useEmailTemplate(key: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.emailTemplate(key),
    queryFn: () => messagingService.getTemplate(key),
    enabled: Boolean(key) && enabled,
  });
}

export function useEmailTemplatePreview(
  key: string,
  draft: EmailTemplatePreviewPayload,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.emailTemplatePreview(key, draft),
    queryFn: () => messagingService.previewTemplate(key, draft),
    enabled: Boolean(key) && enabled,
    staleTime: Infinity,
    retry: false,
  });
}

export function useUpdateEmailTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      payload,
    }: {
      key: string;
      payload: UpdateEmailTemplatePayload;
    }) => messagingService.updateTemplate(key, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messaging', 'templates'] });
    },
  });
}

export function useResetEmailTemplate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (key: string) => messagingService.resetTemplate(key),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messaging', 'templates'] });
    },
  });
}

export function useSendTestEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      key,
      payload,
    }: {
      key: string;
      payload: SendTestEmailPayload;
    }) => messagingService.sendTestEmail(key, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messaging', 'logs'] });
    },
  });
}

export function useEmailLogs(filters: EmailLogFilters) {
  return useQuery({
    queryKey: queryKeys.emailLogs(filters),
    queryFn: () => messagingService.listLogs(filters),
  });
}

export function useEmailLog(id: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.emailLog(id),
    queryFn: () => messagingService.getLog(id),
    enabled: Boolean(id) && enabled,
  });
}

export function useEmailLogsSummary() {
  return useQuery({
    queryKey: queryKeys.emailLogsSummary,
    queryFn: () => messagingService.logsSummary(),
  });
}
