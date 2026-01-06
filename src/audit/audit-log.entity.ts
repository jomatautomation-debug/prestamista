import { Column, Entity } from 'typeorm';

import { BaseEntity } from '../common/entities/base.entity';

@Entity({ name: 'audit_logs' })
export class AuditLog extends BaseEntity {
  @Column({ type: 'varchar', length: 64 })
  actorId!: string;

  @Column({ type: 'varchar', length: 32 })
  role!: string;

  @Column({ type: 'varchar', length: 64 })
  action!: string;

  @Column({ type: 'varchar', length: 64 })
  entity!: string;

  @Column({ type: 'varchar', length: 64 })
  entityId!: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown> | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ip?: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  deviceId?: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  gpsHash?: string | null;
}
