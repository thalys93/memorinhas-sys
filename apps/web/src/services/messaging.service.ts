import api from './api';
import type {
  EmailLog,
  EmailLogDetail,
  EmailLogFilters,
  EmailLogsSummary,
  EmailTemplate,
  EmailTemplatePreview,
  EmailTemplatePreviewPayload,
  EmailTemplateSummary,
  PaginatedResponse,
  SendTestEmailPayload,
  SendTestEmailResponse,
  UpdateEmailTemplatePayload,
} from '@/types/api';

export const messagingService = {
  listTemplates: () =>
    api
      .get<{ items: EmailTemplateSummary[] }>('/auth/messaging/templates')
      .then((r) => r.data.items),

  getTemplate: (key: string) =>
    api
      .get<{ template: EmailTemplate }>(`/auth/messaging/templates/${key}`)
      .then((r) => r.data.template),

  updateTemplate: (key: string, payload: UpdateEmailTemplatePayload) =>
    api
      .patch<{ template: EmailTemplate }>(
        `/auth/messaging/templates/${key}`,
        payload,
      )
      .then((r) => r.data.template),

  resetTemplate: (key: string) =>
    api
      .post<{ template: EmailTemplate }>(
        `/auth/messaging/templates/${key}/reset`,
      )
      .then((r) => r.data.template),

  previewTemplate: (key: string, payload: EmailTemplatePreviewPayload = {}) =>
    api
      .post<EmailTemplatePreview>(
        `/auth/messaging/templates/${key}/preview`,
        payload,
      )
      .then((r) => r.data),

  sendTestEmail: (key: string, payload: SendTestEmailPayload) =>
    api
      .post<SendTestEmailResponse>(
        `/auth/messaging/templates/${key}/test`,
        payload,
      )
      .then((r) => r.data),

  listLogs: (filters: EmailLogFilters = {}) =>
    api
      .get<PaginatedResponse<EmailLog>>('/auth/messaging/logs', {
        params: filters,
      })
      .then((r) => r.data),

  getLog: (id: string) =>
    api
      .get<{ log: EmailLogDetail }>(`/auth/messaging/logs/${id}`)
      .then((r) => r.data.log),

  logsSummary: () =>
    api
      .get<EmailLogsSummary>('/auth/messaging/logs/summary')
      .then((r) => r.data),
};
