import { Injectable } from '@nestjs/common';
import { S3Client } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class StorageService {
  private readonly client: S3Client;
  private readonly presignClient: S3Client;
  private readonly bucket: string;
  private readonly endpoint: string | undefined;
  private readonly publicBase: string | undefined;

  constructor(configService: ConfigService) {
    const endpoint = configService.get<string>('S3_ENDPOINT');
    const publicBaseEnv = configService.get<string>('S3_PUBLIC_BASE');
    const coerceHost = (url?: string | null) =>
      url?.replace('localhost', '172.20.10.12').replace('127.0.0.1', '172.20.10.12');
    const publicBase = coerceHost(publicBaseEnv) ?? coerceHost(endpoint);

    const baseConfig = {
      region: configService.get<string>('S3_REGION'),
      credentials: {
        accessKeyId: configService.get<string>('S3_ACCESS_KEY') ?? '',
        secretAccessKey: configService.get<string>('S3_SECRET_KEY') ?? '',
      },
      forcePathStyle: true,
    } as const;

    this.client = new S3Client({ ...baseConfig, endpoint });
    this.presignClient = new S3Client({ ...baseConfig, endpoint: publicBase ?? endpoint });

    this.endpoint = endpoint ?? undefined;
    this.publicBase = publicBase ?? undefined;
    this.bucket = configService.get<string>('S3_BUCKET') ?? 'prestamistas-evidence';
  }

  getClient(): S3Client {
    return this.client;
  }

  getBucket(): string {
    return this.bucket;
  }

  getEndpoint(): string | undefined {
    return this.endpoint;
  }

  getPublicBase(): string | undefined {
    return this.publicBase;
  }

  getPresignClient(): S3Client {
    return this.presignClient;
  }
}
