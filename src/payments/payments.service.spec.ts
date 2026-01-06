import { BadRequestException } from '@nestjs/common';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { Client } from '../clients/client.entity';
import { Role } from '../common/enums/role.enum';
import { Loan } from '../loans/loan.entity';
import { Payment } from './payment.entity';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  let service: PaymentsService;
  let repo: any;
  let loansRepo: any;
  let closuresRepo: any;
  let auditService: { log: jest.Mock };
  let qb: any;

  const baseAuth = {
    userId: 'user-1',
    role: Role.Admin,
    deviceId: 'device-1',
    ip: '127.0.0.1',
  } as const;

  const baseLoan = {
    id: 'loan-1',
    status: 'active',
    totalDue: '100.00',
    client: {
      id: 'client-1',
      latitude: '10',
      longitude: '10',
    } as Client,
  } as Loan;

  beforeEach(() => {
    qb = {
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getRawOne: jest.fn(),
    };

    repo = {
      create: jest.fn((data) => ({ ...data })),
      save: jest.fn(async (data: any) => ({ ...data, id: 'pay-1' })),
      createQueryBuilder: jest.fn(() => qb as any),
    } as unknown as Repository<Payment>;

    loansRepo = {
      findOne: jest.fn(),
    } as unknown as Repository<Loan>;

    closuresRepo = {
      findOne: jest.fn(),
    } as unknown as Repository<any>;

    auditService = {
      log: jest.fn().mockResolvedValue(undefined),
    };

    service = new PaymentsService(
      repo as unknown as Repository<Payment>,
      loansRepo as unknown as Repository<Loan>,
      closuresRepo as unknown as Repository<any>,
      auditService as unknown as AuditService,
    );
  });

  it('rejects when no device id is provided', async () => {
    const dto = { loanId: 'loan-1', amount: 10, method: 'cash', latitude: 0, longitude: 0 };

    await expect(service.create(dto as any, { ...baseAuth, deviceId: '' } as any)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(loansRepo.findOne).not.toHaveBeenCalled();
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('rejects when GPS is outside the geofence', async () => {
    loansRepo.findOne.mockResolvedValue({
      ...baseLoan,
      client: { id: 'client-1', latitude: '0', longitude: '0' } as Client,
    });
    qb.getRawOne.mockResolvedValue({ sum: '0' });

    const dto = { loanId: 'loan-1', amount: 10, method: 'cash', latitude: 10, longitude: 10 };

    await expect(service.create(dto as any, baseAuth as any)).rejects.toBeInstanceOf(BadRequestException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('rejects missed payment without video evidence', async () => {
    loansRepo.findOne.mockResolvedValue(baseLoan);
    qb.getRawOne.mockResolvedValue({ sum: '0' });

    const dto = {
      loanId: 'loan-1',
      amount: 0,
      method: 'cash',
      latitude: 10,
      longitude: 10,
      reason: 'not_found',
    };

    await expect(service.create(dto as any, baseAuth as any)).rejects.toThrow(
      'Video evidence is required for missed payment',
    );
  });

  it('rejects when amount exceeds remaining balance', async () => {
    loansRepo.findOne.mockResolvedValue(baseLoan);
    qb.getRawOne.mockResolvedValue({ sum: '95' });

    const dto = { loanId: 'loan-1', amount: 10, method: 'cash', latitude: 10, longitude: 10 };

    await expect(service.create(dto as any, baseAuth as any)).rejects.toThrow('Amount exceeds remaining balance');
  });

  it('creates payment when valid (append-only)', async () => {
    loansRepo.findOne.mockResolvedValue(baseLoan);
    qb.getRawOne.mockResolvedValue({ sum: '0' });

    const dto = { loanId: 'loan-1', amount: 50, method: 'cash', latitude: 10.0001, longitude: 10.0001 };

    const result = await service.create(dto as any, baseAuth as any);

    expect(repo.create).toHaveBeenCalledTimes(1);
    expect(repo.save).toHaveBeenCalledTimes(1);
    expect(result.status).toBe('paid');
    expect(result.amount).toBe('50.00');
    expect(result.deviceId).toBe(baseAuth.deviceId);
    expect(auditService.log).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'payment_recorded', entityId: 'pay-1' }),
    );
  });
});
