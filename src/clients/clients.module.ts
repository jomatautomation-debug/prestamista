import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../audit/audit.module';
import { Client } from './client.entity';
import { ClientsController } from './clients.controller';
import { ClientsService } from './clients.service';
import { Loan } from '../loans/loan.entity';
import { DailyClosure } from '../daily-closures/daily-closure.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Client, Loan, DailyClosure]), AuditModule],
  controllers: [ClientsController],
  providers: [ClientsService],
  exports: [ClientsService],
})
export class ClientsModule {}
