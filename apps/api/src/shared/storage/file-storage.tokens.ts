import type { Readable } from 'stream';

export const FILE_STORAGE = Symbol('FILE_STORAGE');

export type StoredFile = {
  storageKey: string;
};

export interface FileStorage {
  save(
    relativeDir: string,
    originalName: string,
    buffer: Buffer,
    contentType?: string,
    fileName?: string,
  ): Promise<StoredFile>;

  openReadStream(storageKey: string): Promise<Readable>;

  exists(storageKey: string): Promise<boolean>;

  deleteIfExists(storageKey: string | null | undefined): Promise<void>;
}
