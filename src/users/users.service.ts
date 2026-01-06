import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Role } from '../common/enums/role.enum';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly repo: Repository<User>) { }

  async findByEmailNormalized(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    return this.repo
      .createQueryBuilder('u')
      .where('LOWER(u.email) = :email', { email: normalized })
      .getOne();
  }

  async findById(id: string): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }

  async createLenderSkeleton(email: string, passwordHash: string): Promise<User> {
    const normalized = email.trim().toLowerCase();
    const existing = await this.findByEmailNormalized(normalized);
    if (existing) {
      return existing;
    }
    const entity = this.repo.create({
      email: normalized,
      passwordHash,
      role: Role.Lender,
      isActive: false,
      mustChangePassword: true,
      isDeletable: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
    return this.repo.save(entity);
  }

  async createLenderAccount(payload: {
    email: string;
    passwordHash: string;
    fullName?: string | null;
    phone?: string | null;
    zone?: string | null;
    isActive?: boolean;
    documentId?: string | null;
    address?: string | null;
    startDate?: Date | null;
    profilePhotoUrl?: string | null;
    vehicleType?: string | null;
    vehiclePlate?: string | null;
    vehicleColor?: string | null;
    vehicleNotes?: string | null;
  }): Promise<User> {
    const normalized = payload.email.trim().toLowerCase();
    const existing = await this.findByEmailNormalized(normalized);
    if (existing) {
      throw new ConflictException('El prestamista ya existe');
    }

    const entity = this.repo.create({
      email: normalized,
      passwordHash: payload.passwordHash,
      role: Role.Lender,
      isActive: payload.isActive ?? true,
      mustChangePassword: true,
      isDeletable: true,
      failedLoginAttempts: 0,
      lockedUntil: null,
      fullName: payload.fullName ?? null,
      phone: payload.phone ?? null,
      zone: payload.zone ?? null,
      documentId: payload.documentId ?? null,
      address: payload.address ?? null,
      startDate: payload.startDate ?? null,
      profilePhotoUrl: payload.profilePhotoUrl ?? null,
      vehicleType: payload.vehicleType ?? null,
      vehiclePlate: payload.vehiclePlate ?? null,
      vehicleColor: payload.vehicleColor ?? null,
      vehicleNotes: payload.vehicleNotes ?? null,
    });

    return this.repo.save(entity);
  }

  async updatePassword(userId: string, passwordHash: string, mustChangePassword: boolean): Promise<void> {
    await this.repo.update(userId, {
      passwordHash,
      mustChangePassword,
      passwordUpdatedAt: new Date(),
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
  }

  async setLastLoginAt(userId: string, at: Date): Promise<void> {
    await this.repo.update(userId, { lastLoginAt: at });
  }

  async setActiveStatus(userId: string, isActive: boolean): Promise<void> {
    await this.repo.update(userId, { isActive, lockedUntil: null });
  }

  async recordFailedLogin(userId: string, lockThreshold: number, lockMinutes: number): Promise<void> {
    const user = await this.findById(userId);
    if (!user) return;
    const attempts = (user.failedLoginAttempts ?? 0) + 1;
    const update: Partial<User> = { failedLoginAttempts: attempts };
    if (attempts >= lockThreshold) {
      const lockedUntil = new Date();
      lockedUntil.setMinutes(lockedUntil.getMinutes() + lockMinutes);
      update.lockedUntil = lockedUntil;
    }
    await this.repo.update(userId, update);
  }

  async resetFailedLogin(userId: string): Promise<void> {
    await this.repo.update(userId, { failedLoginAttempts: 0, lockedUntil: null });
  }

  async createAdmin(seed: { email: string; passwordHash: string; isDeletable?: boolean }): Promise<User> {
    const normalized = seed.email.trim().toLowerCase();
    const existing = await this.findByEmailNormalized(normalized);
    if (existing) return existing;
    const user = this.repo.create({
      email: normalized,
      passwordHash: seed.passwordHash,
      role: Role.Admin,
      isActive: true,
      mustChangePassword: true,
      passwordUpdatedAt: null,
      isDeletable: seed.isDeletable ?? false,
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
    return this.repo.save(user);
  }

  async listLenders(): Promise<
    Array<
      Pick<
        User,
        | 'id'
        | 'email'
        | 'fullName'
        | 'phone'
        | 'zone'
        | 'isActive'
        | 'lastLoginAt'
        | 'createdAt'
        | 'documentId'
        | 'address'
        | 'startDate'
        | 'profilePhotoUrl'
        | 'vehicleType'
        | 'vehiclePlate'
        | 'vehicleColor'
        | 'vehicleNotes'
      >
    >
  > {
    const lenders = await this.repo.find({ where: { role: Role.Lender }, order: { createdAt: 'DESC' } });
    return lenders.map((l) => ({
      id: l.id,
      email: l.email,
      fullName: l.fullName ?? null,
      phone: l.phone ?? null,
      zone: l.zone ?? null,
      isActive: l.isActive,
      lastLoginAt: l.lastLoginAt ?? null,
      createdAt: l.createdAt,
      documentId: l.documentId ?? null,
      address: l.address ?? null,
      startDate: l.startDate ?? null,
      profilePhotoUrl: l.profilePhotoUrl ?? null,
      vehicleType: l.vehicleType ?? null,
      vehiclePlate: l.vehiclePlate ?? null,
      vehicleColor: l.vehicleColor ?? null,
      vehicleNotes: l.vehicleNotes ?? null,
      latitude: l.latitude ? Number(l.latitude) : null,
      longitude: l.longitude ? Number(l.longitude) : null,
      lastLocationAt: l.lastLocationAt ?? null,
      batteryLevel: l.batteryLevel ?? null,
      isOnline: l.isOnline ?? false,
      deviceStatusUpdatedAt: l.deviceStatusUpdatedAt ?? null,
    }));
  }
  async forceUnlockAdmin(userId: string, passwordHash?: string): Promise<void> {
    const update: Partial<User> = {
      failedLoginAttempts: 0,
      lockedUntil: null,
      isActive: true,
    };
    if (passwordHash) {
      update.passwordHash = passwordHash;
    }
    await this.repo.update(userId, update);
  }

  async updateLocation(userId: string, latitude: number, longitude: number, batteryLevel?: number, isOnline?: boolean): Promise<void> {
    const update: Partial<User> = {
      latitude: latitude.toString(),
      longitude: longitude.toString(),
      lastLocationAt: new Date(),
    };
    if (batteryLevel !== undefined) update.batteryLevel = batteryLevel;
    if (isOnline !== undefined) {
      update.isOnline = isOnline;
      update.deviceStatusUpdatedAt = new Date();
    }
    await this.repo.update(userId, update);
  }
}
