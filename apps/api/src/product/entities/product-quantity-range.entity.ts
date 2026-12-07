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
 * Faixa de preço por quantidade.
 *
 * Ex.: de 1 a 10 unidades por R$ 3,00 cada; de 11 a 20 unidades por R$ 2,70
 * cada; de 21 unidades em diante (max_quantity nulo) por R$ 2,50 cada.
 */
@Entity('product_quantity_ranges')
@Unique('UQ_product_quantity_ranges_product_min', ['product', 'minQuantity'])
export class ProductQuantityRange {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Product, (product) => product.quantityRanges, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  product: Product;

  @Column({ name: 'min_quantity', type: 'int' })
  minQuantity: number;

  @Column({ name: 'max_quantity', type: 'int', nullable: true })
  maxQuantity: number | null;

  @Column({ name: 'unit_price', type: 'decimal', precision: 10, scale: 2 })
  unitPrice: number;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
