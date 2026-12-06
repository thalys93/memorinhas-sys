import api from './api';
import type {
  CreateOfferPayload,
  Offer,
  PaginatedResponse,
  UpdateOfferPayload,
} from '@/types/api';

export const offerService = {
  list: (page = 1, limit = 50) =>
    api
      .get<PaginatedResponse<Offer>>('/auth/offers', {
        params: { page, limit },
      })
      .then((r) => r.data),

  get: (id: string) =>
    api.get<{ found: Offer }>(`/auth/offers/${id}`).then((r) => r.data.found),

  create: (payload: CreateOfferPayload) =>
    api
      .post<{ offer: Offer }>('/auth/offers/create', payload)
      .then((r) => r.data.offer),

  update: (id: string, payload: UpdateOfferPayload) =>
    api
      .patch<{ offer: Offer }>(`/auth/offers/update/${id}`, payload)
      .then((r) => r.data.offer),

  remove: (id: string) => api.delete(`/auth/offers/delete/${id}`),
};
