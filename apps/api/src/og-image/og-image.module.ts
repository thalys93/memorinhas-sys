import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FileStorageModule } from 'src/shared/storage/file-storage.module';
import { OgImageController } from './og-image.controller';
import { OgImageService } from './og-image.service';

@Module({
  imports: [ConfigModule, FileStorageModule],
  controllers: [OgImageController],
  providers: [OgImageService],
  exports: [OgImageService],
})
export class OgImageModule {}
