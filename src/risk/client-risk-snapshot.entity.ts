import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';

import { Client } from '../clients/client.entity';

export type RiskCategory = 'confiable' | 'riesgoso' | 'no_elegible';

@Entity('client_risk_snapshots')
export class ClientRiskSnapshot {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @Column({ type: 'timestamptz' })
  @Index('IDX_risk_calculatedAt')
  calculatedAt!: Date;

  @ManyToOne(() => Client, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'clientId' })
  @Index('IDX_risk_client')
  client!: Client;

  @Column({ type: 'uuid' })
  clientId!: string;

  @Column({ type: 'numeric', precision: 5, scale: 2 })
  score!: string;

  @Column({ type: 'varchar', length: 16 })
  category!: RiskCategory;

  @Column({ type: 'numeric', precision: 6, scale: 4, nullable: true })
  onTimeRatio!: string | null;

  @Column({ type: 'integer', nullable: true })
  diasMora12m!: number | null;

  @Column({ type: 'numeric', precision: 6, scale: 4, nullable: true })
  freqAtrasos90d!: string | null;

  @Column({ type: 'numeric', precision: 10, scale: 4, nullable: true })
  pendRatio!: string | null;

  @Column({ type: 'jsonb', nullable: true })
  signals!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  reasonCodes!: string[] | null;
}
