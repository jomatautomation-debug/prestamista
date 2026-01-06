import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import * as bcrypt from 'bcrypt';
import { randomBytes, randomUUID } from 'crypto';
import { Repository } from 'typeorm';

import { AuditService } from '../audit/audit.service';
import { Role } from '../common/enums/role.enum';
import { ActivationToken } from './activation-token.entity';
import { RefreshToken } from './refresh-token.entity';
import { ActivateAccountDto } from './dto/activate-account.dto';
import { LoginDto } from './dto/login.dto';
import { LogoutDto } from './dto/logout.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { UsersService } from '../users/users.service';
import { CreateLenderDto } from '../users/dto/create-lender.dto';
import { StorageService } from '../storage/storage.service';

type RequestMeta = { ip?: string | null; userAgent?: string | null; deviceId?: string | null };

@Injectable()
export class AuthService {
  private readonly saltRounds = 12;
  private readonly lockThreshold = 5;
  private readonly lockMinutes = 15;
  private readonly accessSecret: string;
  private readonly refreshTokenDays: number;
  private readonly refreshSecret: string;
  private readonly allowedProfileMime = new Set(['image/jpeg', 'image/png', 'image/jpg']);
  private readonly maxProfileSize = 10_000_000;

  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly storage: StorageService,
    @InjectRepository(RefreshToken) private readonly refreshRepo: Repository<RefreshToken>,
    @InjectRepository(ActivationToken) private readonly activationRepo: Repository<ActivationToken>,
    private readonly auditService: AuditService,
  ) {
    this.accessSecret = this.configService.get<string>('JWT_ACCESS_SECRET') ?? '';
    if (!this.accessSecret) {
      throw new Error('JWT_ACCESS_SECRET is missing');
    }

    this.refreshSecret = this.configService.get<string>('JWT_REFRESH_SECRET') ?? '';
    if (!this.refreshSecret) {
      throw new Error('JWT_REFRESH_SECRET is missing');
    }

    const refreshDaysRaw = this.configService.get<string>('REFRESH_TOKEN_DAYS');
    if (refreshDaysRaw === undefined) {
      throw new Error('REFRESH_TOKEN_DAYS is missing');
    }

    const parsedDays = Number(refreshDaysRaw);
    if (!Number.isFinite(parsedDays) || parsedDays <= 0) {
      throw new Error('REFRESH_TOKEN_DAYS must be a positive number');
    }

    this.refreshTokenDays = parsedDays;
  }

  private getRefreshTtlMs(): number {
    return this.refreshTokenDays * 24 * 60 * 60 * 1000;
  }

  private getActivationTtlMs(): number {
    const hours = Number(this.configService.get('ACTIVATION_TOKEN_HOURS') ?? 24);
    return hours > 0 ? hours * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  }

  async createLenderAccount(
    dto: CreateLenderDto,
    actor: { id: string; role: Role; ip?: string | null; userAgent?: string | null; deviceId?: string | null },
    profilePhoto?: Express.Multer.File,
  ): Promise<{ id: string; email: string }> {
    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);
    const startDate = this.parseStartDate(dto.startDate);
    let profilePhotoUrl = dto.profilePhotoUrl ?? null;

    if (profilePhoto) {
      profilePhotoUrl = await this.uploadProfilePhoto(profilePhoto, dto.email);
    }

    const lender = await this.usersService.createLenderAccount({
      email: dto.email,
      passwordHash,
      fullName: dto.fullName,
      phone: dto.phone,
      zone: dto.zone,
      isActive: dto.isActive ?? true,
      documentId: dto.documentId ?? null,
      address: dto.address ?? null,
      startDate,
      profilePhotoUrl,
      vehicleType: dto.vehicleType ?? null,
      vehiclePlate: dto.vehiclePlate ?? null,
      vehicleColor: dto.vehicleColor ?? null,
      vehicleNotes: dto.vehicleNotes ?? null,
    });

    await this.auditService.log({
      actorId: actor.id,
      role: actor.role,
      action: 'lender_created',
      entity: 'user',
      entityId: lender.id,
      metadata: { email: lender.email },
      ip: actor.ip ?? null,
      deviceId: actor.deviceId ?? null,
    });

    return { id: lender.id, email: lender.email };
  }

  private parseStartDate(raw?: string | null): Date | null {
    if (!raw) return null;
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      throw new BadRequestException('Fecha de inicio inválida');
    }
    return parsed;
  }

  private async uploadProfilePhoto(file: Express.Multer.File, identifier: string): Promise<string> {
    const mime = (file.mimetype ?? '').toLowerCase();
    if (!mime || !this.allowedProfileMime.has(mime)) {
      throw new BadRequestException('Formato de foto no soportado');
    }

    if (!file.size || file.size <= 0 || file.size > this.maxProfileSize) {
      throw new BadRequestException('La foto de perfil es muy pesada');
    }

    const ext = mime === 'image/png' ? 'png' : 'jpg';
    const safeId = identifier.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') || 'lender';
    const key = `lenders/${safeId}-${Date.now()}.${ext}`;

    try {
      await this.storage.getClient().send(
        new PutObjectCommand({
          Bucket: this.storage.getBucket(),
          Key: key,
          Body: file.buffer,
          ContentType: mime,
          ACL: 'public-read',
        }),
      );
      return this.buildPublicUrl(key);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error uploading lender profile photo', error);
      throw new InternalServerErrorException('No pudimos guardar la foto de perfil');
    }
  }

  private buildPublicUrl(key: string): string {
    const configured = this.configService.get<string>('S3_PUBLIC_BASE');
    if (configured) {
      return `${configured.replace(/\/+$/, '')}/${key}`;
    }

    const endpoint = this.configService.get<string>('S3_ENDPOINT') ?? '';
    if (endpoint) {
      return `${endpoint.replace(/\/+$/, '')}/${this.storage.getBucket()}/${key}`;
    }

    return `https://${this.storage.getBucket()}.s3.amazonaws.com/${key}`;
  }

  async login(
    dto: LoginDto,
    meta: RequestMeta = {},
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    role: Role;
    mustChangePassword: boolean;
    user: { id: string; email: string; role: Role };
  }>
  {
    const email = dto.email.trim().toLowerCase();
    const now = new Date();
    const user = await this.usersService.findByEmailNormalized(email);

    // eslint-disable-next-line no-console
    console.log('Login attempt for', email);
    // eslint-disable-next-line no-console
    console.log('USER FOUND:', user?.email, user?.role, user?.isActive);

    if (!user) {
      await this.auditService.log({
        actorId: 'unknown',
        role: Role.Lender,
        action: 'login_fail',
        entity: 'user',
        entityId: 'unknown',
        metadata: { emailAttempt: email, reason: 'not_found' },
        ip: meta.ip ?? null,
        deviceId: meta.deviceId ?? null,
      });
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (user.lockedUntil && user.lockedUntil > now) {
      await this.auditService.log({
        actorId: user.id,
        role: user.role,
        action: 'login_fail',
        entity: 'user',
        entityId: user.id,
        metadata: { reason: 'locked', emailAttempt: email },
        ip: meta.ip ?? null,
        deviceId: meta.deviceId ?? null,
      });
      throw new ForbiddenException('Cuenta bloqueada temporalmente');
    }

    if (!user.isActive) {
      await this.auditService.log({
        actorId: user?.id ?? 'unknown',
        role: user?.role ?? Role.Lender,
        action: 'login_fail',
        entity: 'user',
        entityId: user?.id ?? 'unknown',
        metadata: { emailAttempt: email, reason: 'inactive' },
        ip: meta.ip ?? null,
        deviceId: meta.deviceId ?? null,
      });
      throw new ForbiddenException('Usuario inactivo');
    }

    if (!user.passwordHash) {
      // eslint-disable-next-line no-console
      console.error('Password hash missing for user', user.id);
      await this.auditService.log({
        actorId: user.id,
        role: user.role,
        action: 'login_fail',
        entity: 'user',
        entityId: user.id,
        metadata: { emailAttempt: email, reason: 'password_missing' },
        ip: meta.ip ?? null,
        deviceId: meta.deviceId ?? null,
      });
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    // eslint-disable-next-line no-console
    console.log('PASSWORD MATCH:', isValid);
    if (!isValid) {
      await this.usersService.recordFailedLogin(user.id, this.lockThreshold, this.lockMinutes);
      await this.auditService.log({
        actorId: user.id,
        role: user.role,
        action: 'login_fail',
        entity: 'user',
        entityId: user.id,
        metadata: { emailAttempt: email },
        ip: meta.ip ?? null,
        deviceId: meta.deviceId ?? null,
      });
      throw new UnauthorizedException('Credenciales inválidas');
    }

    await this.usersService.resetFailedLogin(user.id);
  await this.usersService.setLastLoginAt(user.id, now);

    await this.revokeAllTokensForUser(user.id, 'login_new_device');

    const accessToken = await this.signAccessToken(user.id, user.role, user.email);
    // eslint-disable-next-line no-console
    console.log('Access token generado');

    const refresh = await this.issueRefreshToken(user.id, meta);
    // eslint-disable-next-line no-console
    console.log('Refresh token hash guardado');

    await this.auditService.log({
      actorId: user.id,
      role: user.role,
      action: 'login_success',
      entity: 'user',
      entityId: user.id,
      metadata: { ip: meta.ip ?? undefined, userAgent: meta.userAgent ?? undefined },
      ip: meta.ip ?? null,
      deviceId: meta.deviceId ?? null,
    });

    // eslint-disable-next-line no-console
    console.log('Login completado exitosamente');

    return {
      accessToken,
      refreshToken: refresh,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
      user: { id: user.id, email: user.email, role: user.role },
    };
  }

  async refresh(dto: RefreshTokenDto, meta: RequestMeta = {}): Promise<{ accessToken: string; refreshToken: string; role: Role }>
  {
    const { tokenId, secret } = this.parseCompoundToken(dto.refreshToken);
    const token = await this.refreshRepo.findOne({ where: { id: tokenId }, relations: ['user'] });
    if (!token || token.revoked) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const user = token.user;
    const now = new Date();
    if (token.expiresAt <= now) {
      await this.revokeToken(tokenId, 'expired');
      throw new UnauthorizedException('Credenciales inválidas');
    }
    if (!user.isActive) {
      await this.revokeToken(tokenId, 'user_inactive');
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const validSecret = await bcrypt.compare(secret, token.tokenHash);
    if (!validSecret) {
      await this.revokeToken(tokenId, 'invalid_secret');
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Enforce single device per lender
    if (meta.deviceId && token.deviceId && token.deviceId !== meta.deviceId) {
      await this.revokeToken(tokenId, 'session_conflict_device');
      throw new ForbiddenException('SESSION_CONFLICT');
    }

    if (user.passwordUpdatedAt && token.createdAt < user.passwordUpdatedAt) {
      await this.revokeAllTokensForUser(user.id, 'password_changed');
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const accessToken = await this.signAccessToken(user.id, user.role, user.email);
    await this.revokeToken(tokenId, 'rotated');
    const newRefresh = await this.issueRefreshToken(user.id, meta);

    await this.refreshRepo.update({ id: tokenId }, { lastUsedAt: new Date() });

    await this.auditService.log({
      actorId: user.id,
      role: user.role,
      action: 'refresh',
      entity: 'user',
      entityId: user.id,
      metadata: { tokenId, reason: 'rotation', deviceId: meta.deviceId ?? token.deviceId ?? null },
      ip: meta.ip ?? null,
      deviceId: meta.deviceId ?? null,
    });

    return { accessToken, refreshToken: newRefresh, role: user.role };
  }

  async logout(userId: string | null, dto: LogoutDto, meta: RequestMeta = {}): Promise<void> {
    if (dto.refreshToken) {
      const { tokenId } = this.parseCompoundToken(dto.refreshToken);
      await this.revokeToken(tokenId, 'logout');
    }
    await this.auditService.log({
      actorId: userId ?? 'unknown',
      role: Role.Lender,
      action: 'logout',
      entity: 'user',
      entityId: userId ?? 'unknown',
      ip: meta.ip ?? null,
      deviceId: meta.deviceId ?? null,
    });
  }

  async activateAccount(dto: ActivateAccountDto, meta: RequestMeta = {}): Promise<void> {
    const { tokenId, secret } = this.parseCompoundToken(dto.token);
    const activation = await this.activationRepo.findOne({ where: { id: tokenId }, relations: ['user'] });
    if (!activation || activation.usedAt) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    const now = new Date();
    if (activation.expiresAt <= now) {
      await this.activationRepo.update(tokenId, { usedAt: new Date() });
      throw new UnauthorizedException('Credenciales inválidas');
    }
    const secretValid = await bcrypt.compare(secret, activation.tokenHash);
    if (!secretValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);
    await this.usersService.updatePassword(activation.user.id, passwordHash, false);
    await this.usersService.setActiveStatus(activation.user.id, true);
    await this.revokeAllTokensForUser(activation.user.id, 'account_activated');
    await this.activationRepo.update(tokenId, { usedAt: new Date() });

    await this.auditService.log({
      actorId: activation.user.id,
      role: activation.user.role,
      action: 'account_activated',
      entity: 'user',
      entityId: activation.user.id,
      metadata: { activationId: tokenId },
      ip: meta.ip ?? null,
      deviceId: meta.deviceId ?? null,
    });

    await this.auditService.log({
      actorId: activation.user.id,
      role: activation.user.role,
      action: 'password_changed',
      entity: 'user',
      entityId: activation.user.id,
      metadata: { reason: 'activation' },
      ip: meta.ip ?? null,
      deviceId: meta.deviceId ?? null,
    });
  }

  async createLenderWithActivation(email: string, actor: { id: string; role: Role }, meta: RequestMeta = {}): Promise<string> {
    const tempHash = await bcrypt.hash(randomBytes(24).toString('hex'), this.saltRounds);
    const lender = await this.usersService.createLenderSkeleton(email, tempHash);

    const tokenId = randomUUID();
    const secret = randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(secret, this.saltRounds);
    const expiresAt = new Date(Date.now() + this.getActivationTtlMs());

    const activation = this.activationRepo.create({
      id: tokenId,
      user: lender,
      tokenHash,
      expiresAt,
      usedAt: null,
    });
    await this.activationRepo.save(activation);

    const plainToken = `${tokenId}.${secret}`;

    await this.auditService.log({
      actorId: actor.id,
      role: actor.role,
      action: 'lender_created',
      entity: 'user',
      entityId: lender.id,
      metadata: { activationId: tokenId },
      ip: meta.ip ?? null,
      deviceId: meta.deviceId ?? null,
    });

    return plainToken;
  }

  async resetLenderPassword(userId: string, providedPassword?: string): Promise<{ id: string; password: string }> {
    const password = providedPassword ?? randomBytes(10).toString('base64').slice(0, 12);
    const passwordHash = await bcrypt.hash(password, this.saltRounds);
    await this.usersService.updatePassword(userId, passwordHash, true);
    await this.usersService.setActiveStatus(userId, true);
    await this.revokeAllTokensForUser(userId, 'password_reset');
    await this.auditService.log({
      actorId: 'system',
      role: Role.Admin,
      action: 'password_reset',
      entity: 'user',
      entityId: userId,
      metadata: { reason: 'admin_reset' },
    });
    return { id: userId, password };
  }

  async revokeAllTokensForUser(userId: string, reason: string): Promise<void> {
    await this.refreshRepo
      .createQueryBuilder()
      .update()
      .set({ revoked: true, revokedAt: () => 'NOW()' })
      .where('"userId" = :userId', { userId })
      .execute();
    await this.auditService.log({
      actorId: userId,
      role: Role.Lender,
      action: 'token_revoked',
      entity: 'user',
      entityId: userId,
      metadata: { scope: 'all', reason },
    });
  }

  private async revokeToken(tokenId: string, reason: string): Promise<void> {
    await this.refreshRepo.update({ id: tokenId }, { revoked: true, revokedAt: new Date() });
    await this.auditService.log({
      actorId: 'system',
      role: Role.Admin,
      action: 'token_revoked',
      entity: 'refresh_token',
      entityId: tokenId,
      metadata: { reason },
    });
  }

  private parseCompoundToken(token: string): { tokenId: string; secret: string } {
    const sepIndex = token.indexOf('.');
    if (sepIndex <= 0) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    const tokenId = token.slice(0, sepIndex);
    const secret = token.slice(sepIndex + 1);
    if (!tokenId || !secret) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return { tokenId, secret };
  }

  private async signAccessToken(userId: string, role: Role, email: string): Promise<string> {
    const payload = { sub: userId, role, email };
    return this.jwtService.signAsync(payload, { secret: this.accessSecret });
  }

  private async issueRefreshToken(userId: string, meta: RequestMeta = {}): Promise<string> {
    const tokenId = randomUUID();
    const secret = randomBytes(32).toString('hex');
    const compoundToken = `${tokenId}.${secret}`;

    try {
      const refreshTokenHash = await bcrypt.hash(secret, this.saltRounds);
      const expiresAt = new Date(Date.now() + this.getRefreshTtlMs());

      const entity = this.refreshRepo.create({
        id: tokenId,
        user: { id: userId } as any,
        tokenHash: refreshTokenHash,
        expiresAt,
        revoked: false,
        revokedAt: null,
        deviceId: meta.deviceId ?? null,
        ip: meta.ip ?? null,
        userAgent: meta.userAgent ?? null,
        lastUsedAt: new Date(),
      });

      await this.refreshRepo.save(entity);
      // eslint-disable-next-line no-console
      console.log('Refresh token guardado correctamente');

      return compoundToken;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('ERROR REAL CREANDO REFRESH TOKEN:', error);
      throw new InternalServerErrorException('Error creando refresh token');
    }
  }
}
