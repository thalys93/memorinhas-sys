import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

export type EmailLogStatus = 'sent' | 'fallback' | 'failed' | 'skipped';

@Entity('email_logs')
export class EmailLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('IDX_email_logs_recipient')
  @Column({ type: 'varchar', length: 255 })
  recipient: string;

  @Column({ type: 'varchar', length: 255 })
  subject: string;

  @Index('IDX_email_logs_template_key')
  @Column({
    name: 'template_key',
    type: 'varchar',
    length: 80,
    nullable: true,
  })
  templateKey: string | null;

  @Index('IDX_email_logs_status')
  @Column({ type: 'varchar', length: 20, default: 'sent' })
  status: EmailLogStatus;

  @Column({ type: 'varchar', length: 20, default: '' })
  driver: string;

  @Column({ type: 'text', nullable: true })
  error: string | null;

  @Column({ name: 'preview_url', type: 'text', nullable: true })
  previewUrl: string | null;

  @Column({ type: 'text', nullable: true })
  html: string | null;

  @Index('IDX_email_logs_order_id')
  @Column({ name: 'order_id', type: 'uuid', nullable: true })
  orderId: string | null;

  @Column({ name: 'is_test', type: 'boolean', default: false })
  isTest: boolean;

  @Index('IDX_email_logs_created_at')
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
