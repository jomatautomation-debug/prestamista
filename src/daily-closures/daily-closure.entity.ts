import { Column, Entity, ManyToOne, Unique } from 'typeorm';

import { BaseEntity } from '../common/entities/base.entity';
import { User } from '../users/user.entity';

@Entity({ name: 'daily_closures' })
@Unique(['lender', 'date'])
export class DailyClosure extends BaseEntity {
  @ManyToOne(() => User, { nullable: false })
  lender!: User;

  @Column({ type: 'date' })
  date!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  totalExpected!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  totalCollected!: string;

  @Column({ type: 'integer' })
  paymentsCount!: number;

  @Column({ type: 'integer' })
  missedCount!: number;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  difference!: string;

  @Column({ type: 'varchar', length: 16, default: 'CLOSED' })
  status!: 'OPEN' | 'CLOSED';

  @Column({ type: 'varchar', length: 64 })
  deviceId!: string;

  @Column({ type: 'jsonb', nullable: true })
  paymentIds!: string[] | null;
}
