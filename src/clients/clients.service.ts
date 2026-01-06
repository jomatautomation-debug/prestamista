import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as ngeohash from 'ngeohash';
import Decimal from 'decimal.js';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { Role } from '../common/enums/role.enum';
import { DailyClosure } from '../daily-closures/daily-closure.entity';
import { Loan } from '../loans/loan.entity';
import { Client } from './client.entity';
import { CreateClientDto } from './dto/create-client.dto';

type AuthContext = { userId: string; role: Role; deviceId?: string; gpsHash?: string; ip?: string };

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/jpg']);
const MAX_IMAGE_SIZE_BYTES = 25_000_000; // 25MB

@Injectable()
export class ClientsService {
  constructor(
    @InjectRepository(Client) private readonly repo: Repository<Client>,
    @InjectRepository(Loan) private readonly loansRepo: Repository<Loan>,
    @InjectRepository(DailyClosure) private readonly closuresRepo: Repository<DailyClosure>,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateClientDto, auth: AuthContext): Promise<Client> {
    if (!auth.deviceId) {
      throw new BadRequestException('x-device-id is required');
    }

    await this.ensureDayNotClosed(auth.userId);

    const cleaned = this.normalizeInput(dto);
    this.validateCoordinates(cleaned.latitude, cleaned.longitude);
    this.validateEvidence(cleaned);

    await this.repo.manager.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`client-loan-${auth.userId}`]);

      await this.ensureNotDuplicate(cleaned, manager.getRepository(Client));

      const geohash = ngeohash.encode(cleaned.latitude, cleaned.longitude, 8);
      const status = await this.resolveInitialStatus(cleaned, manager.getRepository(Client));

      const clientEntity = manager.getRepository(Client).create({
        fullName: cleaned.fullNameStored,
        nationalId: cleaned.nationalIdStored,
        phonePrimary: cleaned.phoneStored,
        phoneSecondary: cleaned.phoneSecondaryStored,
        reference: cleaned.referenceStored,
        address: cleaned.addressStored,
        barrio: cleaned.barrioStored,
        ciudad: cleaned.ciudadStored,
        latitude: cleaned.latitude.toString(),
        longitude: cleaned.longitude.toString(),
        geohash,
        clientPhotoUrl: cleaned.clientPhotoUrl,
        clientPhotoMime: cleaned.clientPhotoMime,
        clientPhotoSize: cleaned.clientPhotoSize,
        clientPhotoChecksum: cleaned.clientPhotoChecksum,
        clientPhotoCapturedAt: cleaned.clientPhotoCapturedAt,
        housePhotoUrl: cleaned.housePhotoUrl ?? cleaned.clientPhotoUrl,
        housePhotoMime: cleaned.housePhotoMime ?? cleaned.clientPhotoMime,
        housePhotoSize: cleaned.housePhotoSize ?? cleaned.clientPhotoSize,
        housePhotoChecksum: cleaned.housePhotoChecksum ?? cleaned.clientPhotoChecksum,
        housePhotoCapturedAt: cleaned.housePhotoCapturedAt ?? cleaned.clientPhotoCapturedAt,
        status,
        createdBy: { id: auth.userId } as never,
      });

      const savedClient = await manager.getRepository(Client).save(clientEntity);

      const loan = this.buildInitialLoan(cleaned, auth.userId, savedClient.id);
      const savedLoan = await manager.getRepository(Loan).save(loan);

      await this.auditService.log({
        actorId: auth.userId,
        role: auth.role,
        action: 'client_created',
        entity: 'client',
        entityId: savedClient.id,
        metadata: {
          nationalId: savedClient.nationalId,
          phonePrimary: savedClient.phonePrimary,
          geohash: savedClient.geohash,
          status: savedClient.status,
        },
        deviceId: auth.deviceId,
        gpsHash: auth.gpsHash,
        ip: auth.ip,
      });

      await this.auditService.log({
        actorId: auth.userId,
        role: auth.role,
        action: 'loan_created',
        entity: 'loan',
        entityId: savedLoan.id,
        metadata: {
          clientId: savedClient.id,
          principal: savedLoan.principal,
          installments: savedLoan.installments,
          installmentAmount: savedLoan.installmentAmount,
          interestRate: savedLoan.interestRate,
          interestMode: savedLoan.interestMode,
          startDate: savedLoan.startDate,
        },
        deviceId: auth.deviceId,
        gpsHash: auth.gpsHash,
        ip: auth.ip,
      });
    });

    return this.repo.findOneOrFail({ where: { nationalId: cleaned.nationalIdStored } });
  }

  private async ensureNotDuplicate(dto: NormalizedInput, repo: Repository<Client> = this.repo): Promise<void> {
    const existing = await repo
      .createQueryBuilder('client')
      .where('LOWER(client.nationalId) = :nid', { nid: dto.nationalIdCompare })
      .orWhere('LOWER(client.phonePrimary) = :phone', { phone: dto.phoneCompare })
      .getOne();
    if (existing) {
      throw new ConflictException('Client already exists (nationalId or phone)');
    }

    const normalizedName = dto.fullNameCompare;
    const normalizedRef = dto.referenceCompare;
    const heuristic = await repo
      .createQueryBuilder('client')
      .where('LOWER(client.fullName) = :name', { name: normalizedName })
      .andWhere('LOWER(client.reference) = :reference', { reference: normalizedRef })
      .getOne();

    if (heuristic) {
      throw new ConflictException('Potential duplicate client (name + reference)');
    }
  }

  private normalizeInput(dto: CreateClientDto): NormalizedInput {
    const normalize = (value: string): string =>
      value
        .trim()
        .replace(/\s+/g, ' ')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase();

    const phoneClean = dto.phonePrimary.replace(/[^0-9+]/g, '').toLowerCase();
    const phoneSecondaryClean = dto.phoneSecondary?.replace(/[^0-9+]/g, '').toLowerCase() ?? null;

    return {
      fullNameStored: dto.fullName.trim().replace(/\s+/g, ' '),
      referenceStored: dto.reference?.trim().replace(/\s+/g, ' ') ?? null,
      addressStored: dto.address.trim().replace(/\s+/g, ' '),
      barrioStored: dto.barrio.trim().replace(/\s+/g, ' '),
      ciudadStored: dto.ciudad.trim().replace(/\s+/g, ' '),
      nationalIdStored: dto.nationalId.trim(),
      phoneStored: dto.phonePrimary.trim(),
      phoneSecondaryStored: dto.phoneSecondary?.trim() ?? null,
      fullNameCompare: normalize(dto.fullName),
      referenceCompare: normalize(dto.reference ?? ''),
      nationalIdCompare: dto.nationalId.trim().toLowerCase(),
      phoneCompare: phoneClean,
      phoneSecondaryCompare: phoneSecondaryClean,
      latitude: dto.latitude,
      longitude: dto.longitude,
      clientPhotoUrl: dto.clientPhotoUrl,
      clientPhotoMime: dto.clientPhotoMime,
      clientPhotoSize: dto.clientPhotoSize,
      clientPhotoChecksum: dto.clientPhotoChecksum,
      clientPhotoCapturedAt: new Date(dto.clientPhotoCapturedAt),
      housePhotoUrl: dto.housePhotoUrl ?? null,
      housePhotoMime: dto.housePhotoMime ?? null,
      housePhotoSize: dto.housePhotoSize ?? null,
      housePhotoChecksum: dto.housePhotoChecksum ?? null,
      housePhotoCapturedAt: dto.housePhotoCapturedAt ? new Date(dto.housePhotoCapturedAt) : null,
      principal: dto.principal,
      interestRate: dto.interestRate,
      frequency: dto.frequency,
      installments: dto.installments,
      installmentAmount: dto.installmentAmount,
      startDate: dto.startDate,
      collectionDay: dto.collectionDay,
      observations: dto.observations,
    };
  }

  private validateCoordinates(lat: number, lon: number): void {
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      throw new BadRequestException('Invalid coordinates');
    }
    if (lat < -90 || lat > 90) {
      throw new BadRequestException('Latitude out of range');
    }
    if (lon < -180 || lon > 180) {
      throw new BadRequestException('Longitude out of range');
    }
    if (lat === 0 && lon === 0) {
      throw new BadRequestException('Coordinates (0,0) are not allowed');
    }
  }

  private validateEvidence(input: NormalizedInput): void {
    const entries: Array<{ mime: string; size: number; checksum: string; capturedAt: Date; label: string }> = [
      {
        mime: input.clientPhotoMime,
        size: input.clientPhotoSize,
        checksum: input.clientPhotoChecksum,
        capturedAt: input.clientPhotoCapturedAt,
        label: 'clientPhoto',
      },
    ];

    if (input.housePhotoMime && input.housePhotoSize && input.housePhotoChecksum && input.housePhotoCapturedAt) {
      entries.push({
        mime: input.housePhotoMime,
        size: input.housePhotoSize,
        checksum: input.housePhotoChecksum,
        capturedAt: input.housePhotoCapturedAt,
        label: 'housePhoto',
      });
    }

    const now = Date.now();
    for (const item of entries) {
      const mimeLower = item.mime.toLowerCase();
      if (!ALLOWED_IMAGE_MIME.has(mimeLower)) {
        throw new BadRequestException(`Unsupported mime for ${item.label}`);
      }
      if (item.size <= 0 || item.size > MAX_IMAGE_SIZE_BYTES) {
        throw new BadRequestException(`Invalid size for ${item.label}`);
      }
      if (!item.checksum || item.checksum.trim().length < 6) {
        throw new BadRequestException(`Checksum required for ${item.label}`);
      }
      if (Number.isNaN(item.capturedAt.getTime())) {
        throw new BadRequestException(`Invalid capturedAt for ${item.label}`);
      }
      if (item.capturedAt.getTime() - now > 5 * 60 * 1000) {
        throw new BadRequestException(`CapturedAt is in the future for ${item.label}`);
      }
    }
  }

  private async resolveInitialStatus(input: NormalizedInput, repo: Repository<Client> = this.repo): Promise<string> {
    const coordMatch = await repo.findOne({
      where: { latitude: input.latitude.toString(), longitude: input.longitude.toString() },
    });

    if (coordMatch) {
      return 'review';
    }

    return 'active';
  }
  private buildInitialLoan(input: NormalizedInput, lenderId: string, clientId: string): Loan {
    const principal = new Decimal(input.principal);
    if (principal.lte(0)) {
      throw new BadRequestException('El monto debe ser mayor a 0');
    }
    const rate = new Decimal(input.interestRate);
    if (rate.lte(0)) {
      throw new BadRequestException('La tasa debe ser mayor a 0');
    }
    const installments = new Decimal(input.installments);
    if (installments.lte(0)) {
      throw new BadRequestException('Cuotas inválidas');
    }

    const totalDue = principal.plus(principal.mul(rate).mul(installments)).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const installmentAmount = totalDue.div(installments).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

    const schedule = [] as Array<{ dueDate: string; amount: string; penaltyRate: string }>;
    const start = new Date(input.startDate);
    const intervalDays = input.frequency === 'weekly' ? 7 : 1;
    for (let i = 1; i <= installments.toNumber(); i += 1) {
      const due = new Date(start);
      due.setDate(due.getDate() + intervalDays * i);
      schedule.push({
        dueDate: due.toISOString(),
        amount: installmentAmount.toFixed(2),
        penaltyRate: '0.0000',
      });
    }

    return this.loansRepo.create({
      client: { id: clientId } as never,
      lender: { id: lenderId } as never,
      principal: principal.toFixed(2),
      totalDue: totalDue.toFixed(2),
      installmentAmount: installmentAmount.toFixed(2),
      installments: installments.toNumber(),
      interestMode: input.frequency === 'weekly' ? 'weekly' : 'daily',
      interestRate: rate.toFixed(4),
      penaltyRate: '0.0000',
      schedule,
      rulesApplied: {
        rate: rate.toFixed(4),
        frequency: input.frequency,
        installments: installments.toNumber(),
        locking: 'immutable_principal_rate_installments',
      },
      scoreSnapshot: null,
      startDate: new Date(input.startDate),
      status: 'active',
      deviceId: null,
    });
  }

  private async ensureDayNotClosed(lenderId: string): Promise<void> {
    const today = new Date().toISOString().slice(0, 10);
    const closed = await this.closuresRepo.findOne({ where: { lender: { id: lenderId }, date: today } });
    if (closed) {
      throw new BadRequestException('No puedes crear clientes: día ya cerrado');
    }
  }
}

type NormalizedInput = {
  fullNameStored: string;
  referenceStored: string | null;
  addressStored: string;
  barrioStored: string;
  ciudadStored: string;
  nationalIdStored: string;
  phoneStored: string;
  phoneSecondaryStored: string | null;
  fullNameCompare: string;
  referenceCompare: string;
  nationalIdCompare: string;
  phoneCompare: string;
  phoneSecondaryCompare: string | null;
  latitude: number;
  longitude: number;
  clientPhotoUrl: string;
  clientPhotoMime: string;
  clientPhotoSize: number;
  clientPhotoChecksum: string;
  clientPhotoCapturedAt: Date;
  housePhotoUrl: string | null;
  housePhotoMime: string | null;
  housePhotoSize: number | null;
  housePhotoChecksum: string | null;
  housePhotoCapturedAt: Date | null;
  principal: number;
  interestRate: number;
  frequency: 'daily' | 'weekly';
  installments: number;
  installmentAmount: number;
  startDate: string;
  collectionDay?: string;
  observations?: string;
};
