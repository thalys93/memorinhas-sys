import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { FileStorageModule } from 'src/shared/storage/file-storage.module';
import {
  PUBLIC_UPLOAD_RATE_LIMIT,
  PUBLIC_UPLOAD_RATE_TTL_MS,
} from './storage.constants';
import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';

@Module({
  imports: [
    FileStorageModule,
    // O guard é aplicado apenas no upload público; o módulo é global, mas não
    // registramos APP_GUARD para não throttlar toda a API.
    ThrottlerModule.forRoot([
      {
        ttl: PUBLIC_UPLOAD_RATE_TTL_MS,
        limit: PUBLIC_UPLOAD_RATE_LIMIT,
      },
    ]),
  ],
  controllers: [StorageController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
