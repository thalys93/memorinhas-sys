import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { hashSync } from 'bcrypt';
import { Role } from 'src/roles/entities/role.entity';
import { Store } from 'src/store/entities/store.entity';

@Entity()
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ nullable: false, type: 'text' })
  name: string;

  @Column({ nullable: false, type: 'text', unique: true })
  @Unique(['email'])
  email: string;

  @Column({ nullable: true, type: 'text' })
  @Exclude()
  password?: string | null;

  @Column({ nullable: true, type: 'text' })
  @Exclude()
  recoverToken?: string | null;

  @Column({ nullable: true, type: 'timestamp' })
  @Exclude()
  recoverTokenExpiresAt?: Date | null;

  @Column({ nullable: false, type: 'int', default: 0 })
  @Exclude()
  recoverTokenAttempts?: number;

  @Column({ nullable: false, type: 'boolean', default: false })
  mustChangePassword: boolean;

  @Column({ nullable: true, type: 'text' })
  avatar_url: string;

  @ManyToMany(() => Role, (role) => role.users)
  @JoinTable({ name: 'user_roles' })
  roles: Role[];

  @ManyToMany(() => Store, (store) => store.keepers)
  stores: Store[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @BeforeInsert()
  hashPasswordOnInsert() {
    if (this.password) {
      this.password = hashSync(this.password, 10);
    }
  }

  @Column({ nullable: true, type: 'json', default: {} })
  settings: Record<string, unknown>;
}
