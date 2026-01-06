import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';

import { AuditLog } from '../audit/audit-log.entity';
import { Client } from '../clients/client.entity';
import { DailyClosure } from '../daily-closures/daily-closure.entity';
import { Loan } from '../loans/loan.entity';
import { Payment } from '../payments/payment.entity';
import { ActivationToken } from '../auth/activation-token.entity';
import { RefreshToken } from '../auth/refresh-token.entity';
import { User } from '../users/user.entity';
import { ClientRiskSnapshot } from '../risk/client-risk-snapshot.entity';

export const typeOrmConfig = async (
  configService: ConfigService,
): Promise<TypeOrmModuleOptions> => {
  const common: Partial<DataSourceOptions> = {
    type: 'postgres',
    // Ensure every entity that needs persistence is registered with TypeORM
    entities: [
      User,
      Client,
      Loan,
      Payment,
      DailyClosure,
      AuditLog,
      ActivationToken,
      RefreshToken,
      ClientRiskSnapshot,
    ],
    synchronize: false,
    migrationsRun: false,
    migrationsTableName: 'typeorm_migrations',
    migrations: ['dist/database/migrations/*.js'],
    logging: ['error', 'warn'],
  };

  const dbUrl = configService.get<string>('DB_URL');
  if (dbUrl) {
    return {
      ...(common as DataSourceOptions),
      url: dbUrl,
    } as TypeOrmModuleOptions;
  }

  return {
    ...(common as DataSourceOptions),
    host: configService.get<string>('DB_HOST') ?? 'localhost',
    port: Number(configService.get<number>('DB_PORT') ?? 5432),
    database: configService.get<string>('DB_NAME') ?? 'prestamo_app',
    username: configService.get<string>('DB_USER') ?? 'prestamos_user',
    password:
      configService.get<string>('DB_PASSWORD') ??
      configService.get<string>('DB_PASS') ??
      'prestamos_pass',
  } as TypeOrmModuleOptions;
};
