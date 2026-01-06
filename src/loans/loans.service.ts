import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Decimal from 'decimal.js';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { Client } from '../clients/client.entity';
import { Role } from '../common/enums/role.enum';
import { CreateLoanDto } from './dto/create-loan.dto';
import { Loan } from './loan.entity';

type AuthContext = { userId: string; role: Role; deviceId: string; ip?: string };
type Period = 'daily' | 'weekly' | 'fixed';
type ScheduleEntry = { dueDate: string; amount: string; penaltyRate: string };

const SCALE = 2;
const ROUNDING_MODE = Decimal.ROUND_HALF_UP;

@Injectable()
export class LoansService {
  constructor(
    @InjectRepository(Loan) private readonly repo: Repository<Loan>,
    @InjectRepository(Client) private readonly clientsRepo: Repository<Client>,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateLoanDto, auth: AuthContext): Promise<Loan> {
    if (!auth.deviceId) {
      throw new BadRequestException('x-device-id is required');
    }

    const client = await this.clientsRepo.findOne({ where: { id: dto.clientId } });
    if (!client) {
      throw new NotFoundException('Client not found');
    }
    if (client.status !== 'active') {
      throw new BadRequestException('Client not active');
    }
    if (client.blacklistFlag) {
      throw new BadRequestException('Client is blacklisted');
    }

    const existingActive = await this.repo
      .createQueryBuilder('loan')
      .where('loan.clientId = :clientId', { clientId: dto.clientId })
      .andWhere("loan.status IN ('active','in_progress')")
      .getOne();
    if (existingActive) {
      throw new ConflictException('Client already has an active loan');
    }

    const principal = new Decimal(dto.principal);
    if (principal.lte(0)) {
      throw new BadRequestException('Principal must be positive');
    }
    const interestRate = new Decimal(dto.interestRate);
    const penaltyRate = new Decimal(dto.penaltyRate);

    const totalInterest = this.calculateInterest(principal, interestRate, dto.interestMode, dto.installments);
    const totalDue = principal.plus(totalInterest).toDecimalPlaces(SCALE, ROUNDING_MODE);
    const startDate = dto.startDate ? new Date(dto.startDate) : new Date();

    const { schedule, installmentAmount } = this.buildSchedule(
      totalDue,
      dto.installments,
      dto.interestMode,
      penaltyRate,
      startDate,
    );

    this.validateMath(totalDue, schedule, dto.installments);

    const entity = this.repo.create({
      client: { id: dto.clientId } as Client,
      lender: { id: auth.userId } as never,
      principal: principal.toFixed(SCALE),
      totalDue: totalDue.toFixed(SCALE),
      installmentAmount,
      installments: dto.installments,
      interestMode: dto.interestMode,
      interestRate: interestRate.toFixed(4),
      penaltyRate: penaltyRate.toFixed(4),
      schedule,
      rulesApplied: {
        ...dto.rulesApplied,
        rounding: { scale: SCALE, mode: 'HALF_UP' },
        startDate: startDate.toISOString(),
      },
      scoreSnapshot: dto.scoreSnapshot !== undefined ? new Decimal(dto.scoreSnapshot).toFixed(2) : null,
      startDate,
      status: 'active',
      deviceId: auth.deviceId,
    });

    const saved = await this.repo.save(entity);

    await this.auditService.log({
      actorId: auth.userId,
      role: auth.role,
      action: 'loan_created',
      entity: 'loan',
      entityId: saved.id,
      metadata: {
        clientId: dto.clientId,
        principal: saved.principal,
        totalDue: saved.totalDue,
        interestMode: saved.interestMode,
        interestRate: saved.interestRate,
        penaltyRate: saved.penaltyRate,
        installments: saved.installments,
        installmentAmount: saved.installmentAmount,
        scheduleLength: saved.schedule.length,
        rounding: { scale: SCALE, mode: 'HALF_UP' },
        startDate: saved.startDate,
        status: saved.status,
      },
      deviceId: auth.deviceId,
      ip: auth.ip,
    });

    return saved;
  }

  private calculateInterest(
    principal: Decimal,
    rate: Decimal,
    mode: Period,
    installments: number,
  ): Decimal {
    if (mode === 'fixed') {
      return principal.mul(rate).toDecimalPlaces(SCALE, ROUNDING_MODE);
    }
    return principal.mul(rate).mul(installments).toDecimalPlaces(SCALE, ROUNDING_MODE);
  }

  private buildSchedule(
    totalDue: Decimal,
    installments: number,
    mode: Period,
    penaltyRate: Decimal,
    startDate: Date,
  ): { schedule: ScheduleEntry[]; installmentAmount: string } {
    const base = totalDue.div(installments).toDecimalPlaces(SCALE, ROUNDING_MODE);
    let remaining = totalDue;
    const schedule: ScheduleEntry[] = [];
    const start = new Date(startDate);
    const intervalDays = this.intervalDays(mode);

    for (let i = 1; i <= installments; i += 1) {
      const isLast = i === installments;
      const amountDecimal = isLast
        ? remaining.toDecimalPlaces(SCALE, ROUNDING_MODE)
        : base;
      const due = new Date(start);
      due.setDate(due.getDate() + intervalDays * i);
      schedule.push({
        dueDate: due.toISOString(),
        amount: amountDecimal.toFixed(SCALE),
        penaltyRate: penaltyRate.toFixed(4),
      });
      remaining = remaining.minus(amountDecimal);
    }

    return { schedule, installmentAmount: base.toFixed(SCALE) };
  }

  private validateMath(totalDue: Decimal, schedule: ScheduleEntry[], installments: number): void {
    if (schedule.length !== installments) {
      throw new BadRequestException('Schedule length mismatch');
    }
    const sum = schedule.reduce((acc, item) => acc.plus(new Decimal(item.amount)), new Decimal(0));
    const diff = sum.minus(totalDue).abs();
    if (diff.greaterThan(new Decimal('0.01'))) {
      throw new BadRequestException('Schedule total does not match totalDue');
    }
  }

  private intervalDays(mode: Period): number {
    if (mode === 'daily') return 1;
    if (mode === 'weekly') return 7;
    return 30; // fixed = monthly cadence
  }
}
