import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Store } from 'src/store/entities/store.entity';
import { ProductType } from 'src/product-types/entities/product-type.entity';
import { ProductPricingMode } from 'src/enums/ProductPricingMode';
import type { ProductPriceTier } from './product-price-tier.entity';
import type { ProductQuantityRange } from './product-quantity-range.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'text' })
  name: string;

  /**
   * Preço da unidade avulsa (1 unidade).
   * `null` = produto vendido somente em pacotes promocionais.
   */
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  value: number | null;

  @ManyToOne(() => ProductType, (productType) => productType.products, {
    nullable: false,
    eager: true,
  })
  productType: ProductType;

  @Column({ type: 'json', default: [] })
  product_imgs: string[];

  @Column({ type: 'boolean', default: false })
  freight: boolean;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({
    name: 'pricing_mode',
    type: 'enum',
    enum: ProductPricingMode,
    default: ProductPricingMode.Unit,
  })
  pricingMode: ProductPricingMode;

  /**
   * Quantas unidades existem em 1 item vendido (kit/pacote).
   * Nulo equivale a 1.
   */
  @Column({ name: 'units_per_item', type: 'int', nullable: true })
  unitsPerItem: number | null;

  @OneToMany('ProductPriceTier', 'product', { cascade: true })
  priceTiers: ProductPriceTier[];

  @OneToMany('ProductQuantityRange', 'product', { cascade: true })
  quantityRanges: ProductQuantityRange[];

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'og_image_url', type: 'text', nullable: true })
  ogImageUrl: string | null;

  @Column({ type: 'json', default: [] })
  attributes: Array<{
    fieldId?: string | null;
    type?: string;
    label: string;
    value: string | number | boolean | string[];
    highlight?: boolean;
  }>;

  @ManyToOne(() => Store, (store) => store.products, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  store: Store;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
