import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  ProductControllerProtected,
  ProductControllerPublic,
} from './product.controller';
import { ProductService } from './product.service';
import { Product } from './entities/product.entity';
import { ProductPriceTier } from './entities/product-price-tier.entity';
import { ProductQuantityRange } from './entities/product-quantity-range.entity';
import { ProductType } from 'src/product-types/entities/product-type.entity';
import { ProductAttributeField } from 'src/product-attribute-fields/entities/product-attribute-field.entity';
import { StoreModule } from 'src/store/store.module';
import { OfferModule } from 'src/offer/offer.module';
import { OgImageModule } from 'src/og-image/og-image.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductPriceTier,
      ProductQuantityRange,
      ProductType,
      ProductAttributeField,
    ]),
    StoreModule,
    OfferModule,
    OgImageModule,
  ],
  controllers: [ProductControllerProtected, ProductControllerPublic],
  providers: [ProductService],
  exports: [ProductService],
})
export class ProductModule {}
