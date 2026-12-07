import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from 'src/product/entities/product.entity';
import { appConfig } from 'src/config/app.config';

interface ShareMeta {
  title: string;
  description: string;
  imageUrl: string;
  shareUrl: string;
  canonicalUrl: string;
  siteName: string;
  price?: string;
}

@Injectable()
export class ShareService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
  ) {}

  async renderProductShare(id: string, baseUrl: string): Promise<string> {
    const product = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.store', 'store')
      .where('product.id = :id', { id })
      .andWhere('product.active = :active', { active: true })
      .getOne();

    const siteName = appConfig.storeName;
    const frontendUrl = appConfig.frontendUrl.replace(/\/+$/, '');

    if (!product) {
      const meta: ShareMeta = {
        title: siteName,
        description: `Confira os produtos da ${siteName}.`,
        imageUrl: '',
        shareUrl: `${baseUrl}/`,
        canonicalUrl: frontendUrl,
        siteName,
      };
      return this.render(meta, frontendUrl);
    }

    const storeName = product.store?.name || siteName;
    const shareUrl = `${baseUrl}/p/${product.id}`;
    const canonicalUrl = `${frontendUrl}/produtos/${product.id}`;
    const title = `${product.name} | ${storeName}`;
    const description = this.buildDescription(product, storeName);
    const imageUrl = product.ogImageUrl || this.resolveImageUrl(product.product_imgs?.[0], baseUrl);

    return this.render(
      {
        title,
        description,
        imageUrl,
        shareUrl,
        canonicalUrl,
        siteName: storeName,
        price:
          product.value != null ? Number(product.value).toFixed(2) : undefined,
      },
      canonicalUrl,
    );
  }

  async renderSitemap(): Promise<string> {
    const baseUrl = appConfig.frontendUrl.replace(/\/+$/, '');
    const products = await this.productRepository.find({
      where: { active: true },
      select: ['id', 'updatedAt'],
      order: { updatedAt: 'DESC' },
    });

    const staticRoutes: Array<{ path: string; priority: string }> = [
      { path: '/', priority: '1.0' },
      { path: '/produtos', priority: '0.9' },
      { path: '/termos', priority: '0.3' },
      { path: '/privacidade', priority: '0.3' },
    ];

    const urls = [
      ...staticRoutes.map(
        ({ path, priority }) =>
          `  <url><loc>${baseUrl}${path}</loc><priority>${priority}</priority></url>`,
      ),
      ...products.map((product) => {
        const lastmod = product.updatedAt?.toISOString().slice(0, 10);
        return `  <url><loc>${baseUrl}/produtos/${product.id}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<priority>0.8</priority></url>`;
      }),
    ];

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
  }

  private buildDescription(product: Product, storeName: string): string {
    const raw = (product.description ?? '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const text = raw || `Confira ${product.name} na ${storeName}.`;
    return text.length > 200 ? `${text.slice(0, 197).trimEnd()}...` : text;
  }

  private resolveImageUrl(value: string | undefined, baseUrl: string): string {
    if (!value) return '';
    if (/^(https?:|blob:|data:)/i.test(value)) return value;
    const key = value.replace(/^\/+/, '');
    return `${baseUrl}/api/${appConfig.apiVersion}/storage/files?key=${encodeURIComponent(key)}`;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private render(meta: ShareMeta, redirectUrl: string): string {
    const e = (v: string) => this.escapeHtml(v);
    const imageTags = meta.imageUrl
      ? `
  <meta property="og:image" content="${e(meta.imageUrl)}" />
  <meta property="og:image:alt" content="${e(meta.title)}" />
  <meta name="twitter:image" content="${e(meta.imageUrl)}" />`
      : '';
    const priceTags = meta.price
      ? `
  <meta property="product:price:amount" content="${e(meta.price)}" />
  <meta property="product:price:currency" content="BRL" />`
      : '';

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${e(meta.title)}</title>
  <meta name="description" content="${e(meta.description)}" />
  <link rel="canonical" href="${e(meta.canonicalUrl)}" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="${e(meta.siteName)}" />
  <meta property="og:title" content="${e(meta.title)}" />
  <meta property="og:description" content="${e(meta.description)}" />
  <meta property="og:url" content="${e(meta.shareUrl)}" />${imageTags}${priceTags}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${e(meta.title)}" />
  <meta name="twitter:description" content="${e(meta.description)}" />
  <meta http-equiv="refresh" content="0;url=${e(redirectUrl)}" />
  <script>window.location.replace(${JSON.stringify(redirectUrl)});</script>
</head>
<body>
  <p>Redirecionando para <a href="${e(redirectUrl)}">${e(meta.siteName)}</a>...</p>
</body>
</html>`;
  }
}
