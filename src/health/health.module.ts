import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditLog } from '../audit/audit-log.entity';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([AuditLog])],
  controllers: [HealthController],
  providers: [HealthService],
})
export class HealthModule {}
