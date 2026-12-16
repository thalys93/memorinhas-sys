import { env } from '@/constants/env';
import { assertUploadSize } from '@/constants/upload';
import { storageService } from '@/services/storage.service';

export function buildStorageSlug(name: string, id: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  return `${slug || 'item'}_${id}`;
}

export async function uploadToStorage(
  file: File,
  folder: string,
  filename?: string,
): Promise<string> {
  assertUploadSize(file, 'authenticated');
  const { storageKey } = await storageService.upload(file, folder, filename);
  return storageKey;
}

export function isStorageKey(value?: string | null): value is string {
  return !!value && !/^(https?:|blob:|data:)/i.test(value);
}

export async function uploadToStoragePublic(file: File): Promise<string> {
  assertUploadSize(file, 'public');
  const { storageKey } = await storageService.uploadPublic(file);
  return storageKey;
}

export function resolveStorageUrl(
  value?: string | null,
  version?: string | number | null,
): string {
  if (!value) return '';
  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('blob:') ||
    value.startsWith('data:')
  ) {
    return value;
  }
  const cleanKey = value.replace(/^\/+/, '');
  const url = `${env.apiUrl}/api/${env.apiVersion}/storage/files?key=${encodeURIComponent(cleanKey)}`;
  return version ? `${url}&v=${encodeURIComponent(String(version))}` : url;
}
