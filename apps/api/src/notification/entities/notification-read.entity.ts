import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from 'src/user/entities/user.entity';
import { Notification } from './notification.entity';

@Entity('notification_reads')
@Unique(['user', 'notification'])
export class NotificationRead {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  user: User;

  @ManyToOne(() => Notification, { nullable: false, onDelete: 'CASCADE' })
  notification: Notification;

  @CreateDateColumn({ name: 'read_at' })
  readAt: Date;
}
