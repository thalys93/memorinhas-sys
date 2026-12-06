import api from './api';

export interface StorageUploadResponse {
  storageKey: string;
}

export const storageService = {
  upload: (file: File, folder: string, filename?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post<StorageUploadResponse>('/storage/upload', formData, {
        params: { folder, filename },
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  uploadPublic: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api
      .post<StorageUploadResponse>('/storage/upload/public', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  deleteFile: (key: string) =>
    api
      .delete<{ deleted: boolean }>('/storage/files', { params: { key } })
      .then((r) => r.data),
};
