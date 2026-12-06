import { Module } from '@nestjs/common';
import { FileStorageModule } from 'src/shared/storage/file-storage.module';
import { StorageController } from './storage.controller';
import { StorageService } from './storage.service';

@Module({
  imports: [FileStorageModule],
  controllers: [StorageController],
  providers: [StorageService],
  exports: [StorageService],
})
export class StorageModule {}
