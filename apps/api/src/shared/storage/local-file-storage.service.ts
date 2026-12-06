import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  unlinkSync,
  writeFileSync,
} from 'fs';
import { join } from 'path';
import { randomUUID } from 'crypto';
import type { Readable } from 'stream';

import type { FileStorage, StoredFile } from './file-storage.tokens';

@Injectable()
export class LocalFileStorageService implements FileStorage {
  private readonly rootDir: string;

  constructor(private readonly config: ConfigService) {
    this.rootDir =
      this.config.get<string>('storage.uploadDir') ??
      this.config.get<string>('UPLOAD_DIR') ??
      join(process.cwd(), 'uploads');
    if (!existsSync(this.rootDir)) {
      mkdirSync(this.rootDir, { recursive: true });
    }
  }

  async save(
    relativeDir: string,
    originalName: string,
    buffer: Buffer,
    _contentType?: string,
    fileName?: string,
  ): Promise<StoredFile> {
    const finalName = this.resolveFileName(fileName, originalName);
    const dir = join(this.rootDir, relativeDir);
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    const absolutePath = join(dir, finalName);
    writeFileSync(absolutePath, buffer);
    const storageKey = join(relativeDir, finalName).replace(/\\/g, '/');
    return { storageKey };
  }

  async openReadStream(storageKey: string): Promise<Readable> {
    return createReadStream(this.resolveAbsolutePath(storageKey));
  }

  async exists(storageKey: string): Promise<boolean> {
    return existsSync(this.resolveAbsolutePath(storageKey));
  }

  async deleteIfExists(storageKey: string | null | undefined): Promise<void> {
    if (!storageKey) return;
    const path = this.resolveAbsolutePath(storageKey);
    if (existsSync(path)) {
      unlinkSync(path);
    }
  }

  private resolveAbsolutePath(storageKey: string): string {
    return join(this.rootDir, storageKey);
  }

  private resolveFileName(fileName: string | undefined, originalName: string): string {
    const ext = this.extensionOf(originalName);
    const base = (fileName ?? '')
      .replace(/\\/g, '/')
      .split('/')
      .pop()!
      .replace(/\.\./g, '')
      .replace(/\.[a-z0-9]{1,10}$/i, '')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100);
    return `${base || randomUUID()}${ext}`;
  }

  private extensionOf(originalName: string): string {
    const idx = originalName.lastIndexOf('.');
    if (idx < 0) return '';
    const ext = originalName.slice(idx).toLowerCase();
    if (!/^\.[a-z0-9]{1,10}$/.test(ext)) return '';
    return ext;
  }
}
