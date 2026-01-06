import { Column, Entity, Index, ManyToOne } from 'typeorm';

import { BaseEntity } from '../common/entities/base.entity';
import { Client } from '../clients/client.entity';
import { User } from '../users/user.entity';

@Index('UQ_loans_client_active', ['client'], { where: "status IN ('active','pending')" })
@Entity({ name: 'loans' })
export class Loan extends BaseEntity {
  @ManyToOne(() => Client, { nullable: false })
  client!: Client;

  @ManyToOne(() => User, { nullable: false })
  lender!: User;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  principal!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  totalDue!: string;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  installmentAmount!: string;

  @Column({ type: 'integer' })
  installments!: number;

  @Column({ type: 'varchar', length: 16 })
  interestMode!: 'daily' | 'weekly' | 'fixed';

  @Column({ type: 'numeric', precision: 8, scale: 4 })
  interestRate!: string;

  @Column({ type: 'numeric', precision: 8, scale: 4 })
  penaltyRate!: string;

  @Column({ type: 'jsonb' })
  schedule!: Array<{ dueDate: string; amount: string; penaltyRate: string }>;

  @Column({ type: 'jsonb' })
  rulesApplied!: Record<string, unknown>;

  @Column({ type: 'numeric', precision: 6, scale: 2, nullable: true })
  scoreSnapshot!: string | null;

  @Column({ type: 'timestamptz' })
  startDate!: Date;

  @Column({ type: 'varchar', length: 32, default: 'active' })
  status!: 'pending' | 'active' | 'closed' | 'defaulted';

  @Column({ type: 'varchar', length: 64, nullable: true })
  deviceId!: string | null;
}
