import {
  Controller,
  Delete,
  Get,
  Header,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  ADMIN_ROLES,
  SHOPKEEPER_ROLES,
  USER_ROLES,
} from 'src/enums/RoleGroups';
import { RolesDecorator } from 'src/security/roles.decorator';
import { RolesGuard } from 'src/security/roles.guard';
import {
  AUTH_UPLOAD_MAX_BYTES,
  PUBLIC_UPLOAD_MAX_BYTES,
  PUBLIC_UPLOAD_RATE_LIMIT,
  PUBLIC_UPLOAD_RATE_TTL_MS,
} from './storage.constants';
import { StorageService } from './storage.service';

@ApiTags('Storage Routes')
@Controller('storage')
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Post('upload/public')
  @UseGuards(ThrottlerGuard)
  @Throttle({
    default: {
      limit: PUBLIC_UPLOAD_RATE_LIMIT,
      ttl: PUBLIC_UPLOAD_RATE_TTL_MS,
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: PUBLIC_UPLOAD_MAX_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary: 'Upload público de arquivo para personalização de kit',
  })
  async uploadPublic(@UploadedFile() file: Express.Multer.File) {
    return this.storageService.uploadPublicFile(file);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @RolesDecorator(...USER_ROLES, ...SHOPKEEPER_ROLES, ...ADMIN_ROLES)
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: AUTH_UPLOAD_MAX_BYTES, files: 1 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiQuery({
    name: 'folder',
    required: false,
    type: String,
    example: 'avatars',
  })
  @ApiQuery({
    name: 'filename',
    required: false,
    type: String,
    example: 'avatar',
    description:
      'Nome base desejado para o arquivo (a extensão do arquivo enviado é preservada). Sem ele, um UUID é gerado.',
  })
  @ApiOperation({
    summary: 'Upload autenticado de arquivo no storage (S3/Floci)',
  })
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder = 'assets',
    @Query('filename') filename?: string,
  ) {
    return this.storageService.uploadFile(folder, file, filename);
  }

  @Get('files')
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiQuery({
    name: 'key',
    required: true,
    type: String,
    example: 'assets/uuid.png',
  })
  @ApiOperation({ summary: 'Download/leitura de arquivo por storageKey' })
  async getFile(@Query('key') key: string): Promise<StreamableFile> {
    const stream = await this.storageService.getFileStream(key);
    return new StreamableFile(stream, {
      type: this.resolveMimeType(key),
    });
  }

  private resolveMimeType(key: string): string {
    const ext = key.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'png':
        return 'image/png';
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'webp':
        return 'image/webp';
      case 'gif':
        return 'image/gif';
      case 'avif':
        return 'image/avif';
      case 'pdf':
        return 'application/pdf';
      default:
        // SVG e demais tipos são servidos como download opaco (evita XSS).
        return 'application/octet-stream';
    }
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @RolesDecorator(...USER_ROLES, ...SHOPKEEPER_ROLES, ...ADMIN_ROLES)
  @Delete('files')
  @ApiQuery({
    name: 'key',
    required: true,
    type: String,
    example: 'assets/uuid.png',
  })
  @ApiOperation({ summary: 'Remover arquivo por storageKey' })
  async deleteFile(@Query('key') key: string) {
    await this.storageService.deleteFile(key);
    return { deleted: true };
  }
}
