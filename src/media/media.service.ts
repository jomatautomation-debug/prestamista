import { BadRequestException, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID, createHash } from 'crypto';
import { Readable } from 'stream';

import { AuditService } from '../audit/audit.service';
import { StorageService } from '../storage/storage.service';
import { Role } from '../common/enums/role.enum';
import { PresignRequestDto } from './dto/presign-request.dto';
import { ConfirmRequestDto } from './dto/confirm-request.dto';

export type MediaAuthContext = { userId: string; role: Role; deviceId?: string | null; ip?: string | null };

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly maxSizeBytes = 25 * 1024 * 1024; // 25 MB límite razonable para fotos/videos cortos
  private readonly allowedMime = new Set(['image/jpeg', 'image/png', 'video/mp4', 'video/quicktime']);

  constructor(
    private readonly storage: StorageService,
    private readonly audit: AuditService,
    private readonly config: ConfigService,
  ) {}

  private rewriteToPublic(url: string): string {
    const base = this.storage.getPublicBase() ?? this.config.get<string>('S3_PUBLIC_BASE');
    if (!base) return url;
    try {
      const u = new URL(url);
      const target = new URL(base);
      u.host = target.host;
      u.protocol = target.protocol;
      return u.toString();
    } catch {
      return url;
    }
  }

  async presign(dto: PresignRequestDto, auth: MediaAuthContext) {
    if (!auth.userId) {
      throw new BadRequestException('Actor requerido');
    }
    if (!this.allowedMime.has(dto.mime)) {
      throw new BadRequestException('Tipo de archivo no permitido');
    }
    if (!dto.size || dto.size <= 0 || dto.size > this.maxSizeBytes) {
      throw new BadRequestException('Tamaño de archivo inválido o demasiado grande');
    }
    const bucket = this.storage.getBucket();
    const key = this.buildKey(dto.filename);
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: dto.mime,
      ContentLength: dto.size,
    });
    const expiresIn = 900; // 15 min
    let uploadUrl: string;
    try {
      uploadUrl = await getSignedUrl(this.storage.getPresignClient(), command, { expiresIn });
      uploadUrl = this.rewriteToPublic(uploadUrl);
    } catch (err) {
      this.logger.error(`No se pudo generar URL presign para ${key}: ${err}`);
      throw new InternalServerErrorException('No se pudo preparar la subida');
    }
    const publicUrl = this.buildPublicUrl(key);

    await this.audit.log({
      actorId: auth.userId,
      role: auth.role,
      action: 'media_presign',
      entity: 'media',
      entityId: key,
      metadata: { mime: dto.mime, size: dto.size, bucket },
      deviceId: auth.deviceId ?? null,
      ip: auth.ip ?? null,
    });

    return {
      key,
      bucket,
      uploadUrl,
      publicUrl,
      checksumRequired: true,
      expiresIn,
      mime: dto.mime,
      size: dto.size,
    };
  }

  async confirm(dto: ConfirmRequestDto, auth: MediaAuthContext) {
    const bucket = this.storage.getBucket();
    const key = dto.key;
    let head;
    try {
      head = await this.storage.getClient().send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    } catch (err) {
      this.logger.warn(`HeadObject failed for ${key}: ${err}`);
      throw new BadRequestException('Archivo no encontrado o vacío');
    }
    const size = head.ContentLength ?? 0;
    const mime = head.ContentType ?? 'application/octet-stream';
    if (!size || size <= 0) {
      throw new BadRequestException('Archivo no encontrado o vacío');
    }
    if (!this.allowedMime.has(mime)) {
      throw new BadRequestException('Tipo de archivo no permitido');
    }
    if (size > this.maxSizeBytes) {
      throw new BadRequestException('Archivo demasiado grande');
    }
    const checksum = await this.computeChecksum(bucket, key);
    const publicUrl = this.buildPublicUrl(key);

    await this.audit.log({
      actorId: auth.userId,
      role: auth.role,
      action: 'media_confirm',
      entity: 'media',
      entityId: key,
      metadata: { mime, size, checksum, bucket },
      deviceId: auth.deviceId ?? null,
      ip: auth.ip ?? null,
    });

    return { key, bucket, publicUrl, mime, size, checksum };
  }

  private buildKey(filename?: string): string {
    const safeName = filename?.replace(/[^a-zA-Z0-9_.-]/g, '') ?? 'evidence.jpg';
    const date = new Date();
    const y = date.getUTCFullYear();
    const m = String(date.getUTCMonth() + 1).padStart(2, '0');
    const d = String(date.getUTCDate()).padStart(2, '0');
    const base = `${y}/${m}/${d}`;
    const ext = safeName.includes('.') ? safeName.substring(safeName.lastIndexOf('.') + 1) : 'jpg';
    return `uploads/${base}/${randomUUID()}.${ext}`;
  }

  private buildPublicUrl(key: string): string {
    const explicit = this.storage.getPublicBase() ?? this.config.get<string>('S3_PUBLIC_BASE');
    const bucket = this.storage.getBucket();
    const endpoint = this.storage.getEndpoint();
    const coercedEndpoint = endpoint
      ? endpoint.replace('localhost', '172.20.10.12').replace('127.0.0.1', '172.20.10.12')
      : undefined;
    const base = explicit ?? coercedEndpoint ?? '';
    if (!base) return key;
    return `${base.replace(/\/+$/, '')}/${bucket}/${key}`;
  }

  private async computeChecksum(bucket: string, key: string): Promise<string> {
    try {
      const res = await this.storage.getClient().send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      const body = res.Body as Readable;
      const hash = createHash('sha256');
      await new Promise<void>((resolve, reject) => {
        body.on('data', (chunk) => hash.update(chunk));
        body.on('end', () => resolve());
        body.on('error', (err) => reject(err));
      });
      return hash.digest('hex');
    } catch (err) {
      this.logger.error(`Failed to compute checksum for ${key}: ${err}`);
      throw new InternalServerErrorException('No se pudo calcular el checksum');
    }
  }
}
