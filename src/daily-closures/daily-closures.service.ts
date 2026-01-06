import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Decimal from 'decimal.js';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { Role } from '../common/enums/role.enum';
import { Loan } from '../loans/loan.entity';
import { Payment } from '../payments/payment.entity';
import { DailyClosure } from './daily-closure.entity';
import { CreateDailyClosureDto } from './dto/create-daily-closure.dto';

type AuthContext = { userId: string; role: Role; deviceId: string; ip?: string };
const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || 'America/Bogota';

@Injectable()
export class DailyClosuresService {
  constructor(
    @InjectRepository(DailyClosure) private readonly repo: Repository<DailyClosure>,
    private readonly auditService: AuditService,
  ) {}

  async close(dto: CreateDailyClosureDto, auth: AuthContext): Promise<DailyClosure> {
    if (!auth.deviceId) {
      throw new BadRequestException('x-device-id is required');
    }

    const today = this.currentDate();
    const closureDate = dto.date ? this.parseDate(dto.date) : today;
    if (this.compareDates(closureDate, today) > 0) {
      throw new BadRequestException('Cannot close a future date');
    }

    return this.repo.manager.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`closure-${auth.userId}-${closureDate}`]);

      const closureRepo = manager.getRepository(DailyClosure);
      const loanRepo = manager.getRepository(Loan);
      const paymentRepo = manager.getRepository(Payment);

      await this.ensureNoDuplicate(closureRepo, auth.userId, closureDate);
      await this.ensureSequential(closureRepo, auth.userId, closureDate);

      const { expected, collected, paidCount, missedCount, paymentIds } = await this.computeTotals(
        loanRepo,
        paymentRepo,
        auth.userId,
        closureDate,
      );
      const difference = collected.minus(expected);

      const entity = closureRepo.create({
        lender: { id: auth.userId } as never,
        date: closureDate,
        totalExpected: expected.toFixed(2),
        totalCollected: collected.toFixed(2),
        paymentsCount: paidCount,
        missedCount,
        difference: difference.toFixed(2),
        status: 'CLOSED',
        deviceId: auth.deviceId,
        paymentIds,
      });

      const saved = await closureRepo.save(entity);

      await this.auditService.log({
        actorId: auth.userId,
        role: auth.role,
        action: 'daily_closure_recorded',
        entity: 'daily_closure',
        entityId: saved.id,
        metadata: {
          date: closureDate,
          totalExpected: saved.totalExpected,
          totalCollected: saved.totalCollected,
          paymentsCount: saved.paymentsCount,
          missedCount: saved.missedCount,
          difference: saved.difference,
          paymentIds: paymentIds.length ? paymentIds : undefined,
        },
        deviceId: auth.deviceId,
        ip: auth.ip,
      });

      return saved;
    });
  }

  private async ensureNoDuplicate(repo: Repository<DailyClosure>, lenderId: string, date: string): Promise<void> {
    const existing = await repo.findOne({ where: { lender: { id: lenderId }, date } });
    if (existing) {
      throw new ConflictException('Closure already exists for this date');
    }
  }

  private async ensureSequential(repo: Repository<DailyClosure>, lenderId: string, targetDate: string): Promise<void> {
    const latest = await repo.findOne({ where: { lender: { id: lenderId } }, order: { date: 'DESC' } });
    if (!latest) return; // first closure allowed

    if (this.compareDates(targetDate, latest.date) < 0) {
      throw new BadRequestException('Cannot close past dates after a newer closure');
    }

    const expectedNext = this.addDays(latest.date, 1);
    if (this.compareDates(targetDate, expectedNext) > 0) {
      throw new BadRequestException(`Debes cerrar primero el día ${expectedNext}`);
    }
  }

  private async computeTotals(
    loansRepo: Repository<Loan>,
    paymentsRepo: Repository<Payment>,
    lenderId: string,
    date: string,
  ): Promise<{
    expected: Decimal;
    collected: Decimal;
    paidCount: number;
    missedCount: number;
    paymentIds: string[];
  }> {
    const loans = await loansRepo.find({ where: { lender: { id: lenderId }, status: 'active' } });
    let expected = new Decimal(0);
    for (const loan of loans) {
      for (const entry of loan.schedule ?? []) {
        if ((entry.dueDate ?? '').slice(0, 10) === date) {
          expected = expected.plus(new Decimal(entry.amount));
        }
      }
    }

    const rows = await paymentsRepo
      .createQueryBuilder('p')
      .select("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount ELSE 0 END), 0)", 'paidSum')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'paid' THEN 1 ELSE 0 END), 0)", 'paidCount')
      .addSelect("COALESCE(SUM(CASE WHEN p.status = 'missed' THEN 1 ELSE 0 END), 0)", 'missedCount')
      .where('p.lenderId = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) = :date', { tz: BUSINESS_TIMEZONE, date })
      .getRawOne<{ paidSum: string | null; paidCount: string | null; missedCount: string | null }>();

    const collected = new Decimal(rows?.paidSum ?? 0);
    const paidCount = Number(rows?.paidCount ?? 0);
    const missedCount = Number(rows?.missedCount ?? 0);

    const paymentRows = await paymentsRepo
      .createQueryBuilder('p')
      .select('p.id', 'id')
      .where('p.lenderId = :lenderId', { lenderId })
      .andWhere('DATE(timezone(:tz, p."createdAt")) = :date', { tz: BUSINESS_TIMEZONE, date })
      .orderBy('p.createdAt', 'ASC')
      .getRawMany<{ id: string }>();

    const paymentIds = paymentRows.map((r) => r.id);

    return { expected, collected, paidCount, missedCount, paymentIds };
  }

  private currentDate(): string {
    return this.formatDateInTimezone(new Date());
  }

  private parseDate(input: string): string {
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Invalid date');
    }
    return this.formatDateInTimezone(parsed);
  }

  private addDays(dateStr: string, days: number): string {
    const d = new Date(`${dateStr}T00:00:00`);
    d.setDate(d.getDate() + days);
    return this.formatDateInTimezone(d);
  }

  private compareDates(a: string, b: string): number {
    if (a === b) return 0;
    return a < b ? -1 : 1;
  }

  private formatDateInTimezone(date: Date): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: BUSINESS_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date);

    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    if (!year || !month || !day) {
      throw new BadRequestException('Invalid date formatting');
    }
    return `${year}-${month}-${day}`;
  }
}
