import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Product } from './product.entity';

/**
 * Pacote promocional.
 *
 * `products.value` é o preço da unidade avulsa (1 unidade).
 * Cada pacote representa "N unidades por R$ X" (preço fechado do pacote).
 */
@Entity('product_price_tiers')
@Unique('UQ_product_price_tiers_product_quantity', ['product', 'quantity'])
export class ProductPriceTier {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Product, (product) => product.priceTiers, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  product: Product;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ name: 'total_price', type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  @Column({ type: 'varchar', length: 60, nullable: true })
  label: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
