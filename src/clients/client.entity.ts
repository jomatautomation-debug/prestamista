import { Column, Entity, Index, ManyToOne } from 'typeorm';

import { BaseEntity } from '../common/entities/base.entity';
import { User } from '../users/user.entity';

@Entity({ name: 'clients' })
export class Client extends BaseEntity {
  @Column({ type: 'varchar', length: 240 })
  fullName!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 32 })
  nationalId!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 32 })
  phonePrimary!: string;

  @Column({ type: 'varchar', length: 32, nullable: true })
  phoneSecondary!: string | null;

  @Column({ type: 'varchar', length: 320 })
  address!: string;

  @Column({ type: 'varchar', length: 160 })
  barrio!: string;

  @Column({ type: 'varchar', length: 160 })
  ciudad!: string;

  @Column({ type: 'varchar', length: 240, nullable: true })
  reference!: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 6 })
  latitude!: string;

  @Column({ type: 'numeric', precision: 10, scale: 6 })
  longitude!: string;

  @Index()
  @Column({ type: 'varchar', length: 16 })
  geohash!: string;

  @Column({ type: 'varchar', length: 512 })
  clientPhotoUrl!: string;

  @Column({ type: 'varchar', length: 64 })
  clientPhotoMime!: string;

  @Column({ type: 'integer' })
  clientPhotoSize!: number;

  @Column({ type: 'varchar', length: 128 })
  clientPhotoChecksum!: string;

  @Column({ type: 'timestamptz' })
  clientPhotoCapturedAt!: Date;

  @Column({ type: 'varchar', length: 512, nullable: true })
  housePhotoUrl!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  housePhotoMime!: string | null;

  @Column({ type: 'integer', nullable: true })
  housePhotoSize!: number | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  housePhotoChecksum!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  housePhotoCapturedAt!: Date | null;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status!: string;

  @Column({ type: 'boolean', default: false })
  blacklistFlag!: boolean;

  @ManyToOne(() => User, { nullable: false })
  createdBy!: User;
}
