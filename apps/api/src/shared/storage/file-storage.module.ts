import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import storageConfig from './config/storage.config';
import { FILE_STORAGE } from './file-storage.tokens';
import { LocalFileStorageService } from './local-file-storage.service';
import { S3FileStorageService } from './s3-file-storage.service';

@Module({
  imports: [ConfigModule.forFeature(storageConfig)],
  providers: [
    LocalFileStorageService,
    S3FileStorageService,
    {
      provide: FILE_STORAGE,
      inject: [ConfigService, LocalFileStorageService, S3FileStorageService],
      useFactory: (
        config: ConfigService,
        local: LocalFileStorageService,
        s3: S3FileStorageService,
      ) => (config.get<string>('storage.driver') === 'local' ? local : s3),
    },
  ],
  exports: [FILE_STORAGE],
})
export class FileStorageModule {}
