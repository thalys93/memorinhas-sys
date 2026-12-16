import { BadRequestException } from '@nestjs/common';
import {
  assertAllowedUpload,
  sniffFileMimeType,
  type UploadPolicy,
} from './upload-validation';

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(8),
]);
const JPEG = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0]),
  Buffer.alloc(8),
]);
const PDF = Buffer.from('%PDF-1.4\n');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

function file(
  originalname: string,
  mimetype: string,
  buffer: Buffer,
): Express.Multer.File {
  return {
    originalname,
    mimetype,
    buffer,
    size: buffer.length,
  } as Express.Multer.File;
}

function expectRejected(
  policy: UploadPolicy,
  upload: Express.Multer.File,
): void {
  expect(() => assertAllowedUpload(upload, policy)).toThrow(
    BadRequestException,
  );
}

describe('upload-validation', () => {
  it('detects supported signatures', () => {
    expect(sniffFileMimeType(PNG)).toBe('image/png');
    expect(sniffFileMimeType(JPEG)).toBe('image/jpeg');
    expect(sniffFileMimeType(PDF)).toBe('application/pdf');
    expect(sniffFileMimeType(SVG)).toBeNull();
  });

  it('accepts a raster image on the public policy', () => {
    expect(() =>
      assertAllowedUpload(file('foto.png', 'image/png', PNG), 'public'),
    ).not.toThrow();
  });

  it('rejects SVG on both policies', () => {
    expectRejected('public', file('logo.svg', 'image/svg+xml', SVG));
    expectRejected(
      'authenticated',
      file('logo.svg', 'image/svg+xml', SVG),
    );
  });

  it('rejects executables', () => {
    expectRejected(
      'public',
      file('malware.exe', 'application/octet-stream', Buffer.from('MZ')),
    );
  });

  it('rejects PDF on the public policy and accepts it when authenticated', () => {
    expectRejected('public', file('doc.pdf', 'application/pdf', PDF));
    expect(() =>
      assertAllowedUpload(
        file('doc.pdf', 'application/pdf', PDF),
        'authenticated',
      ),
    ).not.toThrow();
  });

  it('rejects a file whose content does not match the declared type', () => {
    expectRejected('public', file('foto.png', 'image/png', JPEG));
  });

  it('rejects a disallowed extension even with a valid signature', () => {
    expectRejected('public', file('foto.php', 'image/png', PNG));
  });
});
