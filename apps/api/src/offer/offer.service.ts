import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IPaginationOptions, paginate } from 'nestjs-typeorm-paginate';
import { In, Repository } from 'typeorm';
import { AuthUser } from 'src/auth/interfaces/auth-user.interface';
import { applyDiscount, periodsOverlap } from 'src/helpers/offer-pricing';
import { Product } from 'src/product/entities/product.entity';
import { StoreService } from 'src/store/store.service';
import { CreateOfferDto } from './dto/create-offer.dto';
import { UpdateOfferDto } from './dto/update-offer.dto';
import { Offer } from './entities/offer.entity';

export type PublicOffer = {
  id: string;
  name: string;
  discountPercent: number;
  startsAt: Date | null;
  endsAt: Date | null;
};

export type ProductWithOffer = Product & {
  offer?: PublicOffer;
  discountedValue?: number;
};

@Injectable()
export class OfferService {
  constructor(
    @InjectRepository(Offer)
    private readonly offerRepository: Repository<Offer>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly storeService: StoreService,
  ) {}

  async paginate(authUser: AuthUser, options: IPaginationOptions) {
    const store = await this.storeService.assertStoreAccess(authUser);

    const queryBuilder = this.offerRepository
      .createQueryBuilder('offer')
      .leftJoinAndSelect('offer.products', 'product')
      .leftJoin('offer.store', 'store')
      .andWhere('store.id = :storeId', { storeId: store.id })
      .orderBy('offer.createdAt', 'DESC');

    return paginate<Offer>(queryBuilder, options);
  }

  async findOne(id: string, authUser: AuthUser) {
    const store = await this.storeService.assertStoreAccess(authUser);
    const offer = await this.offerRepository.findOne({
      where: { id },
      relations: ['store', 'products', 'products.productType'],
    });

    if (!offer || offer.store.id !== store.id) {
      throw new NotFoundException('api.offer.not.found');
    }

    return { found: offer };
  }

  async create(dto: CreateOfferDto, authUser: AuthUser) {
    const store = await this.storeService.assertStoreAccess(authUser);
    const products = await this.resolveProducts(store.id, dto.productIds);

    const startsAt = dto.startsAt ? new Date(dto.startsAt) : null;
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : null;
    const active = dto.active ?? true;

    this.assertPeriod(startsAt, endsAt);

    if (active) {
      await this.assertNoOverlap(
        store.id,
        products.map((product) => product.id),
        startsAt,
        endsAt,
      );
    }

    const offer = this.offerRepository.create({
      name: dto.name.trim(),
      discountPercent: dto.discountPercent,
      startsAt,
      endsAt,
      active,
      store,
      products,
    });

    await this.offerRepository.save(offer);
    return { message: 'api.offer.created', offer };
  }

  async update(id: string, dto: UpdateOfferDto, authUser: AuthUser) {
    const store = await this.storeService.assertStoreAccess(authUser);
    const offer = await this.offerRepository.findOne({
      where: { id },
      relations: ['store', 'products'],
    });

    if (!offer || offer.store.id !== store.id) {
      throw new NotFoundException('api.offer.not.found');
    }

    const products =
      dto.productIds !== undefined
        ? await this.resolveProducts(store.id, dto.productIds)
        : offer.products;

    const startsAt =
      dto.startsAt !== undefined
        ? dto.startsAt
          ? new Date(dto.startsAt)
          : null
        : offer.startsAt;
    const endsAt =
      dto.endsAt !== undefined
        ? dto.endsAt
          ? new Date(dto.endsAt)
          : null
        : offer.endsAt;
    const active = dto.active ?? offer.active;

    this.assertPeriod(startsAt, endsAt);

    if (active) {
      await this.assertNoOverlap(
        store.id,
        products.map((product) => product.id),
        startsAt,
        endsAt,
        offer.id,
      );
    }

    offer.name = dto.name?.trim() ?? offer.name;
    offer.discountPercent =
      dto.discountPercent !== undefined
        ? dto.discountPercent
        : Number(offer.discountPercent);
    offer.startsAt = startsAt;
    offer.endsAt = endsAt;
    offer.active = active;
    offer.products = products;

    await this.offerRepository.save(offer);
    return { message: 'api.offer.updated', offer };
  }

  async remove(id: string, authUser: AuthUser) {
    const store = await this.storeService.assertStoreAccess(authUser);
    const offer = await this.offerRepository.findOne({
      where: { id },
      relations: ['store'],
    });

    if (!offer || offer.store.id !== store.id) {
      throw new NotFoundException('api.offer.not.found');
    }

    await this.offerRepository.delete(id);
    return { message: 'api.offer.deleted', offerId: id };
  }

  /**
   * Retorna a oferta vigente de cada produto informado.
   * O mapa é indexado pelo id do produto.
   */
  async findApplicableOffers(
    storeId: string,
    productIds: string[],
    at: Date = new Date(),
  ): Promise<Map<string, Offer>> {
    const result = new Map<string, Offer>();
    if (!productIds.length) return result;

    const offers = await this.offerRepository
      .createQueryBuilder('offer')
      .innerJoinAndSelect('offer.products', 'product')
      .where('offer.storeId = :storeId', { storeId })
      .andWhere('offer.active = :active', { active: true })
      .andWhere('(offer.startsAt IS NULL OR offer.startsAt <= :at)', { at })
      .andWhere('(offer.endsAt IS NULL OR offer.endsAt >= :at)', { at })
      .andWhere('product.id IN (:...productIds)', { productIds })
      .getMany();

    const productIdSet = new Set(productIds);

    for (const offer of offers) {
      for (const product of offer.products) {
        if (!productIdSet.has(product.id)) continue;

        const current = result.get(product.id);
        // A sobreposição é bloqueada ao salvar a oferta; o maior desconto
        // fica como salvaguarda caso existam dados legados.
        if (
          !current ||
          Number(offer.discountPercent) > Number(current.discountPercent)
        ) {
          result.set(product.id, offer);
        }
      }
    }

    return result;
  }

  /**
   * Anexa os dados da oferta e o valor com desconto aos produtos
   * retornados pelas rotas públicas.
   */
  async attachOffers<T extends Product>(products: T[]): Promise<T[]> {
    if (!products.length) return products;

    const storeId = products[0].store?.id;
    if (!storeId) return products;

    const offersByProduct = await this.findApplicableOffers(
      storeId,
      products.map((product) => product.id),
    );

    for (const product of products) {
      const offer = offersByProduct.get(product.id);
      if (!offer) continue;

      const discountPercent = Number(offer.discountPercent);
      const withOffer = product as ProductWithOffer;
      withOffer.offer = {
        id: offer.id,
        name: offer.name,
        discountPercent,
        startsAt: offer.startsAt,
        endsAt: offer.endsAt,
      };
      if (product.value !== null && product.value !== undefined) {
        withOffer.discountedValue = applyDiscount(
          Number(product.value),
          discountPercent,
        );
      }
    }

    return products;
  }

  private async resolveProducts(
    storeId: string,
    productIds: string[],
  ): Promise<Product[]> {
    const uniqueIds = [...new Set(productIds)];
    if (!uniqueIds.length) {
      throw new BadRequestException('api.offer.products.required');
    }

    const products = await this.productRepository.find({
      where: { id: In(uniqueIds) },
      relations: ['store'],
    });

    if (products.length !== uniqueIds.length) {
      throw new NotFoundException('api.product.not.found');
    }

    if (products.some((product) => product.store.id !== storeId)) {
      throw new BadRequestException('api.offer.product.store.mismatch');
    }

    return products;
  }

  private assertPeriod(startsAt: Date | null, endsAt: Date | null) {
    if (startsAt && endsAt && endsAt.getTime() <= startsAt.getTime()) {
      throw new BadRequestException('api.offer.period.invalid');
    }
  }

  private async assertNoOverlap(
    storeId: string,
    productIds: string[],
    startsAt: Date | null,
    endsAt: Date | null,
    excludeOfferId?: string,
  ) {
    if (!productIds.length) return;

    const queryBuilder = this.offerRepository
      .createQueryBuilder('offer')
      .innerJoinAndSelect('offer.products', 'product')
      .where('offer.storeId = :storeId', { storeId })
      .andWhere('offer.active = :active', { active: true })
      .andWhere('product.id IN (:...productIds)', { productIds });

    if (excludeOfferId) {
      queryBuilder.andWhere('offer.id != :excludeOfferId', { excludeOfferId });
    }

    const candidates = await queryBuilder.getMany();

    const hasConflict = candidates.some((candidate) =>
      periodsOverlap(
        startsAt,
        endsAt,
        candidate.startsAt,
        candidate.endsAt,
      ),
    );

    if (hasConflict) {
      throw new BadRequestException('api.offer.product.overlap');
    }
  }
}
