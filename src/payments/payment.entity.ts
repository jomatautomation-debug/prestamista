import { Column, Entity, ManyToOne } from 'typeorm';

import { BaseEntity } from '../common/entities/base.entity';
import { Loan } from '../loans/loan.entity';
import { User } from '../users/user.entity';

@Entity({ name: 'payments' })
export class Payment extends BaseEntity {
  @ManyToOne(() => Loan, { nullable: false })
  loan!: Loan;

  @ManyToOne(() => User, { nullable: false })
  lender!: User;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount!: string;

  @Column({ type: 'varchar', length: 16 })
  status!: 'paid' | 'missed';

  @Column({ type: 'varchar', length: 32 })
  method!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  reason!: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 6 })
  latitude!: string;

  @Column({ type: 'numeric', precision: 10, scale: 6 })
  longitude!: string;

  @Column({ type: 'varchar', length: 16 })
  gpsHash!: string;

  @Column({ type: 'varchar', length: 512, nullable: true })
  evidenceVideoUrl!: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  evidenceVideoMime!: string | null;

  @Column({ type: 'integer', nullable: true })
  evidenceVideoSize!: number | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  evidenceVideoChecksum!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  evidenceVideoCapturedAt!: Date | null;

  @Column({ type: 'varchar', length: 64 })
  deviceId!: string;
}
