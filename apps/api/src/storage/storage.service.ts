import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Readable } from 'stream';
import {
  FILE_STORAGE,
  type FileStorage,
  type StoredFile,
} from 'src/shared/storage/file-storage.tokens';
import { assertAllowedUpload } from './upload-validation';

@Injectable()
export class StorageService {
  constructor(
    @Inject(FILE_STORAGE) private readonly fileStorage: FileStorage,
  ) {}

  async uploadPublicFile(file: Express.Multer.File): Promise<StoredFile> {
    assertAllowedUpload(file, 'public');
    return this.persist('assets', file);
  }

  async uploadFile(
    folder: string,
    file: Express.Multer.File,
    fileName?: string,
  ): Promise<StoredFile> {
    assertAllowedUpload(file, 'authenticated');
    return this.persist(folder, file, fileName);
  }

  private async persist(
    folder: string,
    file: Express.Multer.File,
    fileName?: string,
  ): Promise<StoredFile> {
    const sanitizedFolder = this.sanitizePathSegment(folder || 'assets');
    return this.fileStorage.save(
      sanitizedFolder,
      file.originalname,
      file.buffer,
      file.mimetype,
      fileName,
    );
  }

  async getFileStream(storageKey: string): Promise<Readable> {
    const sanitizedKey = this.sanitizeStorageKey(storageKey);
    const exists = await this.fileStorage.exists(sanitizedKey);
    if (!exists) {
      throw new NotFoundException('File not found');
    }
    return this.fileStorage.openReadStream(sanitizedKey);
  }

  async deleteFile(storageKey: string): Promise<void> {
    const sanitizedKey = this.sanitizeStorageKey(storageKey);
    await this.fileStorage.deleteIfExists(sanitizedKey);
  }

  private sanitizePathSegment(segment: string): string {
    const cleaned = segment
      .replace(/\\/g, '/')
      .replace(/\.\./g, '')
      .replace(/^\/+|\/+$/g, '');
    if (!cleaned) {
      throw new BadRequestException('Invalid storage folder');
    }
    return cleaned;
  }

  private sanitizeStorageKey(storageKey: string): string {
    if (!storageKey || storageKey.includes('..')) {
      throw new BadRequestException('Invalid storage key');
    }
    return storageKey.replace(/\\/g, '/').replace(/^\/+/, '');
  }
}
