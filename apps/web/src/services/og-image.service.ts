import api from './api';

export interface GenerateOgImagePayload {
  title: string;
  price?: number;
  productImageUrl: string;
  storeName?: string;
  ctaText?: string;
}

export interface GenerateOgImageResponse {
  url: string;
}

export const ogImageService = {
  generate: (payload: GenerateOgImagePayload) =>
    api
      .post<GenerateOgImageResponse>('/auth/og-image/generate', payload)
      .then((r) => r.data.url),

  generatePublic: (payload: GenerateOgImagePayload) =>
    api
      .post<GenerateOgImageResponse>('/og-image/public/generate', payload)
      .then((r) => r.data.url),
};
