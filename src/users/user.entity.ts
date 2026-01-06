import { Column, Entity, Index } from 'typeorm';

import { BaseEntity } from '../common/entities/base.entity';
import { Role } from '../common/enums/role.enum';

@Entity({ name: 'users' })
export class User extends BaseEntity {
  @Index({ unique: true })
  @Column({ type: 'varchar', length: 320 })
  email!: string;

  @Column({ type: 'varchar', length: 240, nullable: true })
  fullName!: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phone!: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  zone!: string | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  documentId!: string | null;

  @Column({ type: 'varchar', length: 240, nullable: true })
  address!: string | null;

  @Column({ type: 'date', nullable: true })
  startDate!: Date | null;

  @Column({ type: 'varchar', length: 512, nullable: true })
  profilePhotoUrl!: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  vehicleType!: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  vehiclePlate!: string | null;

  @Column({ type: 'varchar', length: 80, nullable: true })
  vehicleColor!: string | null;

  @Column({ type: 'varchar', length: 240, nullable: true })
  vehicleNotes!: string | null;

  @Column({ type: 'varchar', length: 120 })
  passwordHash!: string;

  @Column({ type: 'enum', enum: Role, default: Role.Lender })
  role!: Role;

  @Column({ type: 'varchar', length: 64, nullable: true })
  deviceBinding?: string | null;

  @Column({ type: 'boolean', default: true })
  isActive!: boolean;

  @Column({ type: 'boolean', default: false })
  mustChangePassword!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  passwordUpdatedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastLoginAt!: Date | null;

  @Column({ type: 'boolean', default: true })
  isDeletable!: boolean;

  @Column({ type: 'integer', default: 0 })
  failedLoginAttempts!: number;

  @Column({ type: 'timestamptz', nullable: true })
  lockedUntil!: Date | null;

  @Column({ type: 'numeric', precision: 10, scale: 6, nullable: true })
  latitude!: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 6, nullable: true })
  longitude!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastLocationAt!: Date | null;

  @Column({ type: 'integer', nullable: true })
  batteryLevel?: number | null;

  @Column({ type: 'boolean', default: false })
  isOnline!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  deviceStatusUpdatedAt!: Date | null;
}
