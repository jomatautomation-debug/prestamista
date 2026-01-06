import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Decimal from 'decimal.js';
import * as ngeohash from 'ngeohash';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { Client } from '../clients/client.entity';
import { Role } from '../common/enums/role.enum';
import { DailyClosure } from '../daily-closures/daily-closure.entity';
import { Loan } from '../loans/loan.entity';
import { CreatePaymentDto, MissedReasonEnum } from './dto/create-payment.dto';
import { Payment } from './payment.entity';

type AuthContext = { userId: string; role: Role; deviceId: string; ip?: string };
const ALLOWED_VIDEO_MIME = new Set(['video/mp4', 'video/quicktime']);
const MAX_VIDEO_SIZE_BYTES = 200_000_000; // ~200MB
const MAX_DISTANCE_METERS = 300;
const BUSINESS_TIMEZONE = process.env.BUSINESS_TIMEZONE || 'America/Bogota';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly repo: Repository<Payment>,
    @InjectRepository(Loan) private readonly loansRepo: Repository<Loan>,
    @InjectRepository(DailyClosure) private readonly closuresRepo: Repository<DailyClosure>,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreatePaymentDto, auth: AuthContext): Promise<Payment> {
    if (!auth.deviceId) {
      throw new BadRequestException('x-device-id is required');
    }

    await this.ensurePreviousDayClosed(auth.userId);

    const loan = await this.loansRepo.findOne({ where: { id: dto.loanId }, relations: ['client'] });
    if (!loan) {
      throw new NotFoundException('Loan not found');
    }
    if (loan.status !== 'active') {
      throw new BadRequestException('Loan not active');
    }

    const client = loan.client as Client;
    const distanceMeters = this.computeDistanceMeters(
      Number(client.latitude),
      Number(client.longitude),
      dto.latitude,
      dto.longitude,
    );
    if (distanceMeters > MAX_DISTANCE_METERS) {
      throw new BadRequestException('GPS too far from client location');
    }

    const paymentSum = await this.sumPayments(loan.id);
    const totalDue = new Decimal(loan.totalDue);
    const remaining = totalDue.minus(paymentSum);

    const amountDec = new Decimal(dto.amount);
    if (amountDec.lt(0)) {
      throw new BadRequestException('Amount must be non-negative');
    }
    if (amountDec.gt(remaining)) {
      throw new BadRequestException('Amount exceeds remaining balance');
    }

    const isMissed = amountDec.eq(0);
    if (isMissed) {
      this.validateMissed(dto);
    }

    const gpsHash = ngeohash.encode(dto.latitude, dto.longitude, 8);

    const entity = this.repo.create({
      loan: { id: loan.id } as Loan,
      lender: { id: auth.userId } as never,
      amount: amountDec.toFixed(2),
      status: isMissed ? 'missed' : 'paid',
      method: dto.method,
      reason: isMissed ? dto.reason ?? null : null,
      latitude: dto.latitude.toString(),
      longitude: dto.longitude.toString(),
      gpsHash,
      evidenceVideoUrl: isMissed ? dto.evidenceVideoUrl ?? null : null,
      evidenceVideoMime: isMissed ? dto.evidenceVideoMime ?? null : null,
      evidenceVideoSize: isMissed ? dto.evidenceVideoSize ?? null : null,
      evidenceVideoChecksum: isMissed ? dto.evidenceVideoChecksum ?? null : null,
      evidenceVideoCapturedAt: isMissed && dto.evidenceVideoCapturedAt ? new Date(dto.evidenceVideoCapturedAt) : null,
      deviceId: auth.deviceId,
    });

    const saved = await this.repo.save(entity);

    await this.auditService.log({
      actorId: auth.userId,
      role: auth.role,
      action: 'payment_recorded',
      entity: 'payment',
      entityId: saved.id,
      metadata: {
        loanId: loan.id,
        clientId: client.id,
        status: saved.status,
        amount: saved.amount,
        method: saved.method,
        reason: saved.reason,
        distanceMeters,
        remainingBefore: remaining.toFixed(2),
      },
      deviceId: auth.deviceId,
      gpsHash,
      ip: auth.ip,
    });

    return saved;
  }

  private async sumPayments(loanId: string): Promise<Decimal> {
    const rows = await this.repo
      .createQueryBuilder('payment')
      .select('SUM(payment.amount)', 'sum')
      .where('payment.loanId = :loanId', { loanId })
      .getRawOne<{ sum: string | null }>();
    return new Decimal(rows?.sum ?? 0);
  }

  private validateMissed(dto: CreatePaymentDto): void {
    if (!dto.reason) {
      throw new BadRequestException('reason is required for missed payment');
    }
    if (!MissedReasonEnum.includes(dto.reason)) {
      throw new BadRequestException('Invalid reason');
    }
    const entries = [
      {
        mime: dto.evidenceVideoMime,
        size: dto.evidenceVideoSize,
        checksum: dto.evidenceVideoChecksum,
        url: dto.evidenceVideoUrl,
        capturedAt: dto.evidenceVideoCapturedAt,
      },
    ];
    for (const item of entries) {
      if (!item.url || !item.mime || !item.size || !item.checksum || !item.capturedAt) {
        throw new BadRequestException('Video evidence is required for missed payment');
      }
      const mimeLower = item.mime.toLowerCase();
      if (!ALLOWED_VIDEO_MIME.has(mimeLower)) {
        throw new BadRequestException('Unsupported video mime');
      }
      if (item.size <= 0 || item.size > MAX_VIDEO_SIZE_BYTES) {
        throw new BadRequestException('Invalid video size');
      }
      if (item.checksum.trim().length < 6) {
        throw new BadRequestException('Invalid video checksum');
      }
      const captured = new Date(item.capturedAt);
      if (Number.isNaN(captured.getTime())) {
        throw new BadRequestException('Invalid video capturedAt');
      }
      if (captured.getTime() - Date.now() > 5 * 60 * 1000) {
        throw new BadRequestException('Video capturedAt in future');
      }
    }
  }

  private computeDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const toRad = (deg: number): number => (deg * Math.PI) / 180;
    const R = 6371000; // meters
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }

  private async ensurePreviousDayClosed(lenderId: string): Promise<void> {
    const latest = await this.closuresRepo.findOne({ where: { lender: { id: lenderId } }, order: { date: 'DESC' } });
    if (!latest) return; // first day allowed

    const today = this.formatDateInTimezone(new Date());
    const yesterday = this.addDays(today, -1);
    if (this.compareDates(latest.date, yesterday) < 0) {
      throw new BadRequestException(`Debes cerrar primero el día ${yesterday}`);
    }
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
