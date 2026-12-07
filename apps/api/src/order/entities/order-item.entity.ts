import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Product } from 'src/product/entities/product.entity';
import { Order } from './order.entity';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Order, (order) => order.items, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  order: Order;

  @ManyToOne(() => Product, { nullable: false, onDelete: 'RESTRICT' })
  product: Product;

  @Column({ type: 'int', default: 1 })
  quantity: number;

  @Column({ name: 'package_quantity', type: 'int', default: 1 })
  packageQuantity: number;

  @Column({ name: 'package_count', type: 'int', default: 0 })
  packageCount: number;

  @Column({ name: 'loose_quantity', type: 'int', default: 0 })
  looseQuantity: number;

  @Column({ name: 'units_per_item', type: 'int', default: 1 })
  unitsPerItem: number;

  @Column({
    name: 'package_label',
    type: 'varchar',
    length: 60,
    nullable: true,
  })
  packageLabel: string | null;

  @Column({
    name: 'line_total',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  lineTotal: number;

  @Column({
    name: 'original_line_total',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  originalLineTotal: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  unitValue: number;

  @Column({
    name: 'original_unit_value',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  originalUnitValue: number;

  @Column({
    name: 'discount_percent',
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
  })
  discountPercent: number | null;

  @Column({ name: 'offer_name', type: 'varchar', length: 120, nullable: true })
  offerName: string | null;

  @Column({ type: 'boolean', default: false })
  freight: boolean;

  @Column({ type: 'json', nullable: true })
  customization: { imageUrls: string[] } | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
