import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FILE_STORAGE } from 'src/shared/storage/file-storage.tokens';
import type { FileStorage } from 'src/shared/storage/file-storage.tokens';
import sharp from 'sharp';
import type { GenerateOgImageDto } from './dto/generate-og-image.dto';

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

interface CacheEntry {
  url: string;
  timestamp: number;
}

@Injectable()
export class OgImageService {
  private readonly logger = new Logger(OgImageService.name);
  private readonly publicApiUrl: string;
  private readonly storeName: string;
  private readonly cache = new Map<string, CacheEntry>();
  private readonly cacheTtl = 24 * 60 * 60 * 1000; // 24 hours

  constructor(
    private readonly config: ConfigService,
    @Inject(FILE_STORAGE) private readonly storage: FileStorage,
  ) {
    this.publicApiUrl = this.config.get<string>('app.publicApiUrl', '');
    this.storeName = this.config.get<string>('app.storeName', 'Memorinhas');
  }

  async generate(dto: GenerateOgImageDto): Promise<string> {
    const cacheKey = this.buildCacheKey(dto);

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.cacheTtl) {
      this.logger.log(`Using cached OG image for: ${dto.title}`);
      return cached.url;
    }

    try {
      this.logger.log(`Generating OG image for: ${dto.title}`);

      // Download product image
      const productImageBuffer = await this.downloadImage(dto.productImageUrl);

      // Compose the OG image
      const ogImageBuffer = await this.composeOgImage(
        productImageBuffer,
        dto.title,
        dto.price,
        dto.storeName || this.storeName,
        dto.ctaText,
      );

      // Upload to S3
      const fileName = `og-${Date.now()}.png`;
      const { storageKey } = await this.storage.save(
        'og-images',
        fileName,
        ogImageBuffer,
        'image/png',
      );

      // Return public URL
      const publicUrl = `${this.publicApiUrl}/api/${this.config.get<string>('app.apiVersion', 'v0')}/storage/files?key=${encodeURIComponent(storageKey)}`;

      // Cache the result
      this.cache.set(cacheKey, { url: publicUrl, timestamp: Date.now() });

      this.logger.log(`OG image generated: ${publicUrl}`);
      return publicUrl;
    } catch (error) {
      this.logger.error('Failed to generate OG image', error);
      throw error;
    }
  }

  private buildCacheKey(dto: GenerateOgImageDto): string {
    return JSON.stringify({
      title: dto.title,
      price: dto.price,
      productImageUrl: dto.productImageUrl,
      storeName: dto.storeName,
      ctaText: dto.ctaText,
    });
  }

  private async downloadImage(url: string): Promise<Buffer> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.statusText}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  private async composeOgImage(
    productImage: Buffer,
    title: string,
    price?: number,
    storeName?: string,
    ctaText?: string,
  ): Promise<Buffer> {
    // Create white background
    const background = sharp({
      create: {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    });

    // Resize and crop product image to fit on the left side
    const productImageResized = sharp(productImage)
      .resize(400, 400, {
        fit: 'cover',
        position: 'center',
      })
      .png();

    const productBuffer = await productImageResized.toBuffer();

    // Composite image with product on left, text on right
    const composed = background
      .composite([
        {
          input: productBuffer,
          left: 60,
          top: (OG_HEIGHT - 400) / 2,
        },
      ]);

    // Add text overlays
    let finalImage = composed;

    // Add store name (top right)
    if (storeName) {
      const storeNameSvg = this.createTextSvg(storeName, {
        fontSize: 24,
        color: '#666666',
        x: 500,
        y: 50,
        maxWidth: 640,
      });
      const storeNameBuffer = Buffer.from(storeNameSvg);
      finalImage = finalImage.composite([{ input: storeNameBuffer, left: 0, top: 0 }]);
    }

    // Add title (middle right)
    const titleSvg = this.createTextSvg(title, {
      fontSize: 42,
      color: '#1a1a1a',
      x: 500,
      y: 200,
      maxWidth: 640,
      fontWeight: 'bold',
    });
    const titleBuffer = Buffer.from(titleSvg);
    finalImage = finalImage.composite([{ input: titleBuffer, left: 0, top: 0 }]);

    // Add price (if provided)
    if (price !== undefined) {
      const priceText = `R$ ${price.toFixed(2)}`;
      const priceSvg = this.createTextSvg(priceText, {
        fontSize: 36,
        color: '#22c55e',
        x: 500,
        y: 300,
        maxWidth: 640,
        fontWeight: 'bold',
      });
      const priceBuffer = Buffer.from(priceSvg);
      finalImage = finalImage.composite([{ input: priceBuffer, left: 0, top: 0 }]);
    }

    // Add CTA button (if provided)
    if (ctaText) {
      const ctaY = price !== undefined ? 380 : 340;
      const ctaSvg = this.createButtonSvg(ctaText, 500, ctaY);
      const ctaBuffer = Buffer.from(ctaSvg);
      finalImage = finalImage.composite([{ input: ctaBuffer, left: 0, top: 0 }]);
    }

    return finalImage.png().toBuffer();
  }

  private createTextSvg(
    text: string,
    options: {
      fontSize: number;
      color: string;
      x: number;
      y: number;
      maxWidth: number;
      fontWeight?: string;
    },
  ): string {
    const { fontSize, color, x, y, maxWidth, fontWeight = 'normal' } = options;

    return `
      <svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
        <style>
          .text {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            font-size: ${fontSize}px;
            font-weight: ${fontWeight};
            fill: ${color};
          }
        </style>
        <text x="${x}" y="${y}" class="text">${this.escapeXml(text)}</text>
      </svg>
    `;
  }

  private createButtonSvg(text: string, x: number, y: number): string {
    const buttonText = this.escapeXml(text);
    const buttonWidth = 200;
    const buttonHeight = 50;

    return `
      <svg width="${OG_WIDTH}" height="${OG_HEIGHT}" xmlns="http://www.w3.org/2000/svg">
        <rect x="${x}" y="${y}" width="${buttonWidth}" height="${buttonHeight}" rx="8" fill="#1a1a1a" />
        <text x="${x + buttonWidth / 2}" y="${y + buttonHeight / 2 + 12}" 
              text-anchor="middle" 
              font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" 
              font-size="18" 
              font-weight="600" 
              fill="white">${buttonText}</text>
      </svg>
    `;
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }
}
