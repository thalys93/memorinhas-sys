import api from './api';
import type { ChangePasswordPayload, LoginResponse, User } from '@/types/api';

export const authService = {
  login: (email: string, password: string) =>
    api.post<LoginResponse>('/auth/login', { email, password }).then((r) => r.data),

  me: () =>
    api.get<User | { found: User }>('/auth/me').then((r) => {
      const data = r.data;
      return 'found' in data ? data.found : data;
    }),

  forgotPassword: (email: string) =>
    api
      .post<{ message: string }>('/auth/password/forgot', { email })
      .then((r) => r.data),

  verifyResetCode: (email: string, code: string) =>
    api
      .post<{ message: string }>('/auth/password/verify', { email, code })
      .then((r) => r.data),

  resetPassword: (email: string, code: string, password: string) =>
    api
      .post<LoginResponse>('/auth/password/reset', { email, code, password })
      .then((r) => r.data),

  changePassword: (payload: ChangePasswordPayload) =>
    api
      .patch<LoginResponse>('/auth/password/change', payload)
      .then((r) => r.data),
};
