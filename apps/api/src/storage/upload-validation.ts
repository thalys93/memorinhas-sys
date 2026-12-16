import { BadRequestException } from '@nestjs/common';

export type UploadPolicy = 'public' | 'authenticated';

const RASTER_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;

const RASTER_IMAGE_EXTENSIONS = [
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.avif',
] as const;

const POLICY_RULES: Record<
  UploadPolicy,
  { mimeTypes: readonly string[]; extensions: readonly string[] }
> = {
  // Upload público do customizador: apenas imagens raster. Nada de SVG (XSS),
  // HTML, executáveis ou PDF.
  public: {
    mimeTypes: RASTER_IMAGE_MIME_TYPES,
    extensions: RASTER_IMAGE_EXTENSIONS,
  },
  // Upload autenticado continua aceitando PDF, mas rejeita SVG/executáveis.
  authenticated: {
    mimeTypes: [...RASTER_IMAGE_MIME_TYPES, 'application/pdf'],
    extensions: [...RASTER_IMAGE_EXTENSIONS, '.pdf'],
  },
};

function normalizeMimeType(value: string): string {
  const mime = (value ?? '').toLowerCase().split(';')[0].trim();
  if (mime === 'image/jpg' || mime === 'image/pjpeg') return 'image/jpeg';
  if (mime === 'image/x-png') return 'image/png';
  return mime;
}

function extensionOf(value: string): string {
  const match = /\.([a-z0-9]{1,10})$/i.exec(value ?? '');
  return match ? `.${match[1].toLowerCase()}` : '';
}

function startsWith(buffer: Buffer, bytes: number[]): boolean {
  return (
    buffer.length >= bytes.length &&
    bytes.every((byte, index) => buffer[index] === byte)
  );
}

/**
 * Lê a assinatura real do arquivo. Retorna `null` para qualquer formato fora da
 * allowlist (inclui SVG, HTML e executáveis).
 */
export function sniffFileMimeType(buffer: Buffer): string | null {
  if (!buffer?.length) return null;

  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return 'image/png';
  }

  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return 'image/jpeg';
  }

  const header = buffer.subarray(0, 12).toString('latin1');

  if (header.startsWith('GIF87a') || header.startsWith('GIF89a')) {
    return 'image/gif';
  }

  if (header.slice(0, 4) === 'RIFF' && header.slice(8, 12) === 'WEBP') {
    return 'image/webp';
  }

  if (
    header.slice(4, 8) === 'ftyp' &&
    ['avif', 'avis'].includes(header.slice(8, 12))
  ) {
    return 'image/avif';
  }

  if (startsWith(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return 'application/pdf';
  }

  return null;
}

/**
 * Valida MIME declarado, extensão e assinatura real do arquivo antes de gravá-lo.
 * Lança 400 para qualquer combinação fora da allowlist da política.
 */
export function assertAllowedUpload(
  file: Express.Multer.File,
  policy: UploadPolicy,
): void {
  if (!file?.buffer?.length || !file.originalname) {
    throw new BadRequestException('Arquivo inválido.');
  }

  const rules = POLICY_RULES[policy];
  const declaredMime = normalizeMimeType(file.mimetype);
  const extension = extensionOf(file.originalname);
  const sniffedMime = sniffFileMimeType(file.buffer);

  if (
    !rules.mimeTypes.includes(declaredMime) ||
    !rules.extensions.includes(extension) ||
    !sniffedMime ||
    !rules.mimeTypes.includes(sniffedMime)
  ) {
    throw new BadRequestException('Tipo de arquivo não permitido.');
  }

  if (declaredMime !== sniffedMime) {
    throw new BadRequestException(
      'O conteúdo do arquivo não corresponde ao tipo informado.',
    );
  }
}
