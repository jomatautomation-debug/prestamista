import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditModule } from '../audit/audit.module';
import { Loan } from '../loans/loan.entity';
import { Payment } from '../payments/payment.entity';
import { DailyClosure } from './daily-closure.entity';
import { DailyClosuresController } from './daily-closures.controller';
import { DailyClosuresService } from './daily-closures.service';

@Module({
  imports: [TypeOrmModule.forFeature([DailyClosure, Loan, Payment]), AuditModule],
  controllers: [DailyClosuresController],
  providers: [DailyClosuresService],
  exports: [DailyClosuresService],
})
export class DailyClosuresModule {}
