import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DailyClosure } from '../daily-closures/daily-closure.entity';
import { Client } from '../clients/client.entity';
import { Loan } from '../loans/loan.entity';
import { Payment } from '../payments/payment.entity';
import { AuditModule } from '../audit/audit.module';
import { RouteScoringService } from './route-scoring.service';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

@Module({
  imports: [TypeOrmModule.forFeature([Loan, Payment, Client, DailyClosure]), AuditModule],
  controllers: [DashboardController],
  providers: [DashboardService, RouteScoringService],
})
export class DashboardModule {}
