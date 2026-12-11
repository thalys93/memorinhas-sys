import api from './api';
import type {
  CreateNotificationPayload,
  NotificationEntity,
  NotificationFeedResponse,
  PaginatedResponse,
  UpdateNotificationPayload,
} from '@/types/api';

export const notificationService = {
  list: (page = 1, limit = 50) =>
    api
      .get<PaginatedResponse<NotificationEntity>>('/auth/notifications', {
        params: { page, limit },
      })
      .then((r) => r.data),

  get: (id: string) =>
    api
      .get<{ found: NotificationEntity }>(`/auth/notifications/${id}`)
      .then((r) => r.data.found),

  feed: () =>
    api
      .get<NotificationFeedResponse>('/auth/notifications/feed')
      .then((r) => r.data),

  create: (payload: CreateNotificationPayload) =>
    api
      .post<{ notification: NotificationEntity }>(
        '/auth/notifications/create',
        payload,
      )
      .then((r) => r.data.notification),

  update: (id: string, payload: UpdateNotificationPayload) =>
    api
      .patch<{ notification: NotificationEntity }>(
        `/auth/notifications/update/${id}`,
        payload,
      )
      .then((r) => r.data.notification),

  remove: (id: string) =>
    api.delete(`/auth/notifications/delete/${id}`),

  markRead: (id: string) =>
    api.post(`/auth/notifications/read/${id}`).then((r) => r.data),

  markAllRead: () =>
    api.post('/auth/notifications/read-all').then((r) => r.data),
};
