import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import type { Readable } from 'stream';

import type { FileStorage, StoredFile } from './file-storage.tokens';

@Injectable()
export class S3FileStorageService implements FileStorage {
  private readonly logger = new Logger(S3FileStorageService.name);
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(private readonly config: ConfigService) {
    const endpoint = this.config.get<string>('storage.s3.endpoint');
    const region = this.config.get<string>('storage.s3.region') ?? 'us-east-1';
    const accessKeyId =
      this.config.get<string>('storage.s3.accessKeyId') ?? 'test';
    const secretAccessKey =
      this.config.get<string>('storage.s3.secretAccessKey') ?? 'test';
    const forcePathStyle =
      this.config.get<boolean>('storage.s3.forcePathStyle') ?? true;

    this.bucket =
      this.config.get<string>('storage.s3.bucket') ?? 'memorinha_bkt';

    this.client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle,
    });
  }

  async save(
    relativeDir: string,
    originalName: string,
    buffer: Buffer,
    contentType?: string,
    fileName?: string,
  ): Promise<StoredFile> {
    const finalName = this.resolveFileName(fileName, originalName);
    const normalizedDir = relativeDir
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '');
    const storageKey = normalizedDir
      ? `${normalizedDir}/${finalName}`
      : finalName;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: buffer,
        ...(contentType ? { ContentType: contentType } : {}),
      }),
    );

    return { storageKey };
  }

  async openReadStream(storageKey: string): Promise<Readable> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
      }),
    );

    if (!response.Body) {
      throw new Error(`S3 object body empty: ${storageKey}`);
    }

    return response.Body as Readable;
  }

  async exists(storageKey: string): Promise<boolean> {
    try {
      await this.client.send(
        new HeadObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
        }),
      );
      return true;
    } catch (error: unknown) {
      if (this.isNotFound(error)) return false;
      throw error;
    }
  }

  async deleteIfExists(storageKey: string | null | undefined): Promise<void> {
    if (!storageKey) return;
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this.bucket,
          Key: storageKey,
        }),
      );
    } catch (error: unknown) {
      if (this.isNotFound(error)) return;
      this.logger.warn(`Failed to delete S3 object ${storageKey}`, error);
      throw error;
    }
  }

  private isNotFound(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const e = error as {
      name?: string;
      $metadata?: { httpStatusCode?: number };
    };
    return (
      e.name === 'NotFound' ||
      e.name === 'NoSuchKey' ||
      e.$metadata?.httpStatusCode === 404
    );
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
