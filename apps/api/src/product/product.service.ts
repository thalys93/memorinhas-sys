import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IPaginationOptions, paginate } from 'nestjs-typeorm-paginate';
import { In, Repository } from 'typeorm';
import { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { StoreService } from 'src/store/store.service';
import { OfferService } from 'src/offer/offer.service';
import { ProductType } from 'src/product-types/entities/product-type.entity';
import { ProductAttributeField } from 'src/product-attribute-fields/entities/product-attribute-field.entity';
import { ProductAttributeFieldType } from 'src/enums/ProductAttributeFieldType';
import { ProductPricingMode } from 'src/enums/ProductPricingMode';
import { roundMoney } from 'src/helpers/offer-pricing';
import { OgImageService } from 'src/og-image/og-image.service';
import { Product } from './entities/product.entity';
import { ProductPriceTier } from './entities/product-price-tier.entity';
import { ProductQuantityRange } from './entities/product-quantity-range.entity';
import {
  CreateProductDto,
  ProductAttributeDto,
  ProductAttributeType,
  ProductAttributeValue,
  ProductPriceTierDto,
  ProductQuantityRangeDto,
} from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export type ProductListFilters = {
  search?: string;
  productTypeId?: string;
  minValue?: number;
  maxValue?: number;
  freight?: boolean;
};

type NormalizedAttribute = {
  fieldId: string | null;
  type: ProductAttributeType;
  label: string;
  value: ProductAttributeValue;
  highlight: boolean;
};

const HEX_COLOR_RE = /^#([0-9a-fA-F]{6})$/;

const OFFER_PRICE_EXPR = `COALESCE((SELECT product.value * (1 - offer_price.discount_percent / 100) FROM "offer_products" offer_product_price INNER JOIN "offers" offer_price ON offer_price.id = offer_product_price."offerId" WHERE offer_product_price."productId" = product.id AND offer_price.active = true AND (offer_price.starts_at IS NULL OR offer_price.starts_at <= now()) AND (offer_price.ends_at IS NULL OR offer_price.ends_at >= now()) ORDER BY offer_price.discount_percent DESC LIMIT 1), product.value)`;

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductType)
    private readonly productTypeRepository: Repository<ProductType>,
    @InjectRepository(ProductAttributeField)
    private readonly attributeFieldRepository: Repository<ProductAttributeField>,
    @InjectRepository(ProductPriceTier)
    private readonly priceTierRepository: Repository<ProductPriceTier>,
    @InjectRepository(ProductQuantityRange)
    private readonly quantityRangeRepository: Repository<ProductQuantityRange>,
    private readonly storeService: StoreService,
    private readonly offerService: OfferService,
    private readonly ogImageService: OgImageService,
  ) {}

  async paginate(
    authUser: AuthUser,
    options: IPaginationOptions,
    filters: ProductListFilters = {},
  ) {
    const store = await this.storeService.assertStoreAccess(authUser);

    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.store', 'store')
      .leftJoinAndSelect('product.productType', 'productType')
      .leftJoinAndSelect('product.priceTiers', 'priceTier')
      .leftJoinAndSelect('product.quantityRanges', 'quantityRange')
      .andWhere('store.id = :storeId', { storeId: store.id });

    this.applyFilters(queryBuilder, filters);
    queryBuilder.orderBy('product.createdAt', 'DESC');
    const result = await paginate<Product>(queryBuilder, options);
    await this.offerService.attachOffers(result.items);
    return result;
  }

  async paginatePublic(
    brandUrl: string,
    options: IPaginationOptions,
    filters: ProductListFilters = {},
  ) {
    const queryBuilder = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.store', 'store')
      .leftJoinAndSelect('product.productType', 'productType')
      .leftJoinAndSelect('product.priceTiers', 'priceTier')
      .leftJoinAndSelect('product.quantityRanges', 'quantityRange')
      .andWhere('store.brand_url = :brandUrl', { brandUrl })
      .andWhere('product.active = :active', { active: true });

    this.applyFilters(queryBuilder, filters, true);
    queryBuilder.orderBy('product.createdAt', 'DESC');
    const result = await paginate<Product>(queryBuilder, options);
    await this.offerService.attachOffers(result.items);
    return result;
  }

  async findOne(id: string, authUser: AuthUser) {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['store', 'productType', 'priceTiers', 'quantityRanges'],
    });

    if (!product) {
      throw new NotFoundException('api.product.not.found');
    }

    const store = await this.storeService.assertStoreAccess(authUser);
    if (product.store.id !== store.id) {
      throw new NotFoundException('api.product.not.found');
    }

    await this.offerService.attachOffers([product]);

    return { found: product };
  }

  async findOnePublic(brandUrl: string, id: string) {
    const product = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.store', 'store')
      .leftJoinAndSelect('product.productType', 'productType')
      .leftJoinAndSelect('product.priceTiers', 'priceTier')
      .leftJoinAndSelect('product.quantityRanges', 'quantityRange')
      .where('product.id = :id', { id })
      .andWhere('store.brand_url = :brandUrl', { brandUrl })
      .andWhere('product.active = :active', { active: true })
      .getOne();

    if (!product) {
      throw new NotFoundException('api.product.not.found');
    }

    await this.offerService.attachOffers([product]);

    return { found: product };
  }

  async create(createProductDto: CreateProductDto, authUser: AuthUser) {
    const store = await this.storeService.assertStoreAccess(authUser);

    const productType = await this.resolveProductType(
      createProductDto.productTypeId,
    );

    const {
      productTypeId: _productTypeId,
      attributes,
      priceTiers,
      quantityRanges,
      ...productData
    } = createProductDto;

    const pricingMode = this.resolvePricingMode(createProductDto);
    const normalizedRanges = this.normalizeQuantityRanges(quantityRanges);
    const normalizedTiers = this.normalizePriceTiers(priceTiers);

    if (pricingMode === ProductPricingMode.Ranges && !normalizedRanges.length) {
      throw new BadRequestException('api.product.quantity_range.required');
    }

    const hasUnitPrice =
      productData.value !== null && productData.value !== undefined;

    if (!hasUnitPrice && pricingMode !== ProductPricingMode.Packages) {
      throw new BadRequestException('api.product.value.required');
    }

    if (!hasUnitPrice && !normalizedTiers.length) {
      throw new BadRequestException('api.product.price_tier.required');
    }

    const product = this.productRepository.create({
      ...productData,
      value: productData.value ?? null,
      pricingMode,
      unitsPerItem: createProductDto.unitsPerItem ?? null,
      attributes: await this.normalizeAttributes(attributes),
      priceTiers: normalizedTiers.map((tier) =>
        this.priceTierRepository.create(tier),
      ),
      quantityRanges: normalizedRanges.map((range) =>
        this.quantityRangeRepository.create(range),
      ),
      store,
      productType,
    });

    await this.productRepository.save(product);

    // Generate OG image asynchronously
    this.generateOgImageForProduct(product, store.name).catch((error) => {
      this.logger?.error('Failed to generate OG image', error);
    });

    return { message: 'api.product.created', product };
  }

  async update(
    id: string,
    updateProductDto: UpdateProductDto,
    authUser: AuthUser,
  ) {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['store', 'productType', 'priceTiers', 'quantityRanges'],
    });

    if (!product) {
      throw new NotFoundException('api.product.not.found');
    }

    const store = await this.storeService.assertStoreAccess(authUser);
    if (product.store.id !== store.id) {
      throw new NotFoundException('api.product.not.found');
    }

    const {
      productTypeId,
      attributes,
      priceTiers,
      quantityRanges,
      pricingMode,
      unitsPerItem,
      ...rest
    } = updateProductDto;

    Object.assign(product, rest);

    if (pricingMode !== undefined) {
      product.pricingMode = pricingMode;
    }

    if (unitsPerItem !== undefined) {
      product.unitsPerItem = unitsPerItem ?? null;
    }

    if (attributes !== undefined) {
      product.attributes = await this.normalizeAttributes(attributes);
    }

    if (productTypeId) {
      product.productType = await this.resolveProductType(productTypeId);
    }

    if (priceTiers !== undefined) {
      await this.replacePriceTiers(product, priceTiers);
    }

    if (quantityRanges !== undefined) {
      await this.replaceQuantityRanges(product, quantityRanges);
    }

    if (
      product.pricingMode === ProductPricingMode.Ranges &&
      !(product.quantityRanges ?? []).length
    ) {
      throw new BadRequestException('api.product.quantity_range.required');
    }

    const hasUnitPrice = product.value !== null && product.value !== undefined;

    if (!hasUnitPrice && product.pricingMode !== ProductPricingMode.Packages) {
      throw new BadRequestException('api.product.value.required');
    }

    if (
      !hasUnitPrice &&
      product.pricingMode === ProductPricingMode.Packages &&
      !(product.priceTiers ?? []).length
    ) {
      throw new BadRequestException('api.product.price_tier.required');
    }

    await this.productRepository.save(product);

    // Generate OG image asynchronously
    this.generateOgImageForProduct(product, store.name).catch((error) => {
      this.logger?.error('Failed to generate OG image', error);
    });

    return { message: 'api.product.updated', product };
  }

  async remove(id: string, authUser: AuthUser) {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['store'],
    });

    if (!product) {
      throw new NotFoundException('api.product.not.found');
    }

    const store = await this.storeService.assertStoreAccess(authUser);
    if (product.store.id !== store.id) {
      throw new NotFoundException('api.product.not.found');
    }

    await this.productRepository.delete(id);
    return { message: 'api.product.deleted', productId: id };
  }

  private applyFilters(
    queryBuilder: ReturnType<Repository<Product>['createQueryBuilder']>,
    filters: ProductListFilters,
    useOfferPrice = false,
  ) {
    const priceColumn = useOfferPrice ? OFFER_PRICE_EXPR : 'product.value';

    if (filters.search?.trim()) {
      queryBuilder.andWhere('LOWER(product.name) LIKE LOWER(:search)', {
        search: `%${filters.search.trim()}%`,
      });
    }

    if (filters.productTypeId) {
      queryBuilder.andWhere('productType.id = :productTypeId', {
        productTypeId: filters.productTypeId,
      });
    }

    if (filters.minValue !== undefined) {
      queryBuilder.andWhere(`${priceColumn} >= :minValue`, {
        minValue: filters.minValue,
      });
    }

    if (filters.maxValue !== undefined) {
      queryBuilder.andWhere(`${priceColumn} <= :maxValue`, {
        maxValue: filters.maxValue,
      });
    }

    if (filters.freight !== undefined) {
      queryBuilder.andWhere('product.freight = :freight', {
        freight: filters.freight,
      });
    }
  }

  private async resolveProductType(productTypeId: string) {
    const productType = await this.productTypeRepository.findOne({
      where: { id: productTypeId, active: true },
    });

    if (!productType) {
      throw new NotFoundException('api.product_type.not.found');
    }

    return productType;
  }

  private async replacePriceTiers(
    product: Product,
    tiers: ProductPriceTierDto[],
  ) {
    const normalized = this.normalizePriceTiers(tiers);

    // Semântica de substituição: o painel envia sempre a lista completa.
    await this.priceTierRepository.delete({ product: { id: product.id } });

    product.priceTiers = normalized.map((tier) =>
      this.priceTierRepository.create({ ...tier, product }),
    );
  }

  private normalizePriceTiers(tiers?: ProductPriceTierDto[]): Array<{
    quantity: number;
    totalPrice: number;
    label: string | null;
    sortOrder: number;
  }> {
    if (!tiers?.length) {
      return [];
    }

    const seen = new Set<number>();

    return [...tiers]
      .map((tier) => {
        const quantity = Number(tier.quantity);
        const totalPrice = Number(tier.totalPrice);

        if (!Number.isInteger(quantity) || quantity < 2) {
          throw new BadRequestException(
            'api.product.price_tier.quantity.invalid',
          );
        }

        if (!Number.isFinite(totalPrice) || totalPrice <= 0) {
          throw new BadRequestException(
            'api.product.price_tier.total_price.invalid',
          );
        }

        if (seen.has(quantity)) {
          throw new BadRequestException(
            'api.product.price_tier.quantity.duplicate',
          );
        }

        seen.add(quantity);

        return {
          quantity,
          totalPrice: roundMoney(totalPrice),
          label: tier.label?.trim() || null,
        };
      })
      .sort((a, b) => a.quantity - b.quantity)
      .map((tier, index) => ({ ...tier, sortOrder: index }));
  }

  private resolvePricingMode(dto: {
    pricingMode?: ProductPricingMode;
    priceTiers?: ProductPriceTierDto[];
    quantityRanges?: ProductQuantityRangeDto[];
  }): ProductPricingMode {
    if (dto.pricingMode) {
      return dto.pricingMode;
    }

    if (dto.quantityRanges?.length) {
      return ProductPricingMode.Ranges;
    }

    if (dto.priceTiers?.length) {
      return ProductPricingMode.Packages;
    }

    return ProductPricingMode.Unit;
  }

  private async replaceQuantityRanges(
    product: Product,
    ranges: ProductQuantityRangeDto[],
  ) {
    const normalized = this.normalizeQuantityRanges(ranges);

    // Semântica de substituição: o painel envia sempre a lista completa.
    await this.quantityRangeRepository.delete({ product: { id: product.id } });

    product.quantityRanges = normalized.map((range) =>
      this.quantityRangeRepository.create({ ...range, product }),
    );
  }

  private normalizeQuantityRanges(
    ranges?: ProductQuantityRangeDto[],
  ): Array<{
    minQuantity: number;
    maxQuantity: number | null;
    unitPrice: number;
    sortOrder: number;
  }> {
    if (!ranges?.length) {
      return [];
    }

    const normalized = [...ranges]
      .map((range) => {
        const minQuantity = Number(range.minQuantity);
        const maxQuantity =
          range.maxQuantity === undefined ||
          range.maxQuantity === null ||
          String(range.maxQuantity).trim() === ''
            ? null
            : Number(range.maxQuantity);
        const unitPrice = Number(range.unitPrice);

        if (!Number.isInteger(minQuantity) || minQuantity < 1) {
          throw new BadRequestException(
            'api.product.quantity_range.min.invalid',
          );
        }

        if (
          maxQuantity !== null &&
          (!Number.isInteger(maxQuantity) || maxQuantity < minQuantity)
        ) {
          throw new BadRequestException(
            'api.product.quantity_range.max.invalid',
          );
        }

        if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
          throw new BadRequestException(
            'api.product.quantity_range.price.invalid',
          );
        }

        return {
          minQuantity,
          maxQuantity,
          unitPrice: roundMoney(unitPrice),
        };
      })
      .sort((a, b) => a.minQuantity - b.minQuantity);

    for (let index = 0; index < normalized.length; index += 1) {
      const range = normalized[index];
      const previous = normalized[index - 1];

      if (
        previous &&
        (previous.maxQuantity === null ||
          range.minQuantity <= previous.maxQuantity)
      ) {
        throw new BadRequestException(
          'api.product.quantity_range.overlap',
        );
      }

      if (range.maxQuantity === null && index !== normalized.length - 1) {
        throw new BadRequestException(
          'api.product.quantity_range.open.must_be_last',
        );
      }
    }

    return normalized.map((range, index) => ({
      ...range,
      sortOrder: index,
    }));
  }

  private async normalizeAttributes(
    attributes?: ProductAttributeDto[],
  ): Promise<NormalizedAttribute[]> {
    if (!attributes?.length) {
      return [];
    }

    const fieldIds = [
      ...new Set(
        attributes
          .map((row) => row.fieldId)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const fields = fieldIds.length
      ? await this.attributeFieldRepository.find({
          where: { id: In(fieldIds) },
        })
      : [];

    const fieldsById = new Map(fields.map((field) => [field.id, field]));
    const usedFieldIds = new Set<string>();
    const normalized: NormalizedAttribute[] = [];

    for (const row of attributes) {
      const label = row.label?.trim();
      if (!label) {
        throw new BadRequestException('api.product.attribute.label.required');
      }

      if (!row.fieldId || row.type === 'legacy') {
        normalized.push(this.toLegacyAttribute(label, row.value, row.highlight));
        continue;
      }

      if (usedFieldIds.has(row.fieldId)) {
        throw new BadRequestException('api.product.attribute.field.duplicate');
      }

      const field = fieldsById.get(row.fieldId);
      if (!field) {
        normalized.push(
          this.toLegacyAttribute(label, row.value, row.highlight),
        );
        continue;
      }

      usedFieldIds.add(field.id);
      normalized.push({
        fieldId: field.id,
        type: field.type,
        label: field.name,
        value: this.validateAttributeValue(field, row.value),
        highlight: row.highlight ?? field.highlight,
      });
    }

    return normalized;
  }

  private toLegacyAttribute(
    label: string,
    value: ProductAttributeValue,
    highlight?: boolean,
  ): NormalizedAttribute {
    const text =
      typeof value === 'string'
        ? value.trim()
        : Array.isArray(value)
          ? value.map(String).join(', ')
          : String(value);

    if (!text) {
      throw new BadRequestException('api.product.attribute.value.required');
    }

    return {
      fieldId: null,
      type: 'legacy',
      label,
      value: text,
      highlight: highlight ?? false,
    };
  }

  private validateAttributeValue(
    field: ProductAttributeField,
    value: ProductAttributeValue,
  ): ProductAttributeValue {
    switch (field.type) {
      case ProductAttributeFieldType.Text: {
        if (typeof value !== 'string' || !value.trim()) {
          throw new BadRequestException('api.product.attribute.value.invalid');
        }
        return value.trim();
      }
      case ProductAttributeFieldType.Number: {
        const num = typeof value === 'number' ? value : Number(value);
        if (!Number.isFinite(num)) {
          throw new BadRequestException('api.product.attribute.value.invalid');
        }
        return num;
      }
      case ProductAttributeFieldType.Boolean: {
        if (typeof value !== 'boolean') {
          throw new BadRequestException('api.product.attribute.value.invalid');
        }
        return value;
      }
      case ProductAttributeFieldType.ColorList: {
        if (!Array.isArray(value) || value.length === 0) {
          throw new BadRequestException('api.product.attribute.value.invalid');
        }
        const colors = value.map((item) => {
          const hex = String(item).trim().toUpperCase();
          if (!HEX_COLOR_RE.test(hex)) {
            throw new BadRequestException(
              'api.product.attribute.value.invalid',
            );
          }
          return hex;
        });
        return colors;
      }
      case ProductAttributeFieldType.Select: {
        if (!Array.isArray(value) || value.length === 0) {
          throw new BadRequestException('api.product.attribute.value.invalid');
        }
        const allowed = new Set(field.options);
        const selected = value.map((item) => String(item).trim());
        if (
          selected.some((item) => !item || !allowed.has(item)) ||
          new Set(selected).size !== selected.length
        ) {
          throw new BadRequestException('api.product.attribute.value.invalid');
        }
        return selected;
      }
      default:
        throw new BadRequestException('api.product.attribute.value.invalid');
    }
  }

  private async generateOgImageForProduct(product: Product, storeName: string) {
    if (!product.product_imgs?.[0]) {
      return;
    }

    try {
      const productImageUrl = this.resolvePublicImageUrl(product.product_imgs[0]);
      const ogPrice =
        product.value !== null && product.value !== undefined
          ? Number(product.value)
          : product.priceTiers?.length
            ? Math.min(
                ...product.priceTiers.map((tier) => Number(tier.totalPrice)),
              )
            : undefined;

      const ogImageUrl = await this.ogImageService.generate({
        title: product.name,
        price: ogPrice,
        productImageUrl,
        storeName,
        ctaText: 'Saiba Mais',
      });

      product.ogImageUrl = ogImageUrl;
      await this.productRepository.save(product);
    } catch (error) {
      this.logger.error('Failed to generate OG image for product', error);
    }
  }

  private resolvePublicImageUrl(url: string): string {
    if (/^(https?:|blob:|data:)/i.test(url)) {
      return url;
    }
    const publicApiUrl = process.env.APP_PUBLIC_URL || '';
    const apiVersion = process.env.API_VERSION || 'v0';
    return `${publicApiUrl}/api/${apiVersion}/storage/files?key=${encodeURIComponent(url)}`;
  }
}
