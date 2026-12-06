import { registerAs } from '@nestjs/config';
import { join } from 'path';

export default registerAs('storage', () => ({
  driver: (process.env.STORAGE_DRIVER || 's3').toLowerCase(),
  uploadDir: process.env.UPLOAD_DIR || join(process.cwd(), 'uploads'),
  s3: {
    endpoint: process.env.AWS_ENDPOINT_URL || 'http://localhost:4566',
    region: process.env.AWS_REGION || 'us-east-1',
    bucket: process.env.AWS_S3_BUCKET || 'memorinha_bkt',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
    forcePathStyle: process.env.AWS_FORCE_PATH_STYLE !== 'false',
  },
}));
