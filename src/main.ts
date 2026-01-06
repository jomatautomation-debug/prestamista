import { Logger, LogLevel, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';
import * as bcrypt from 'bcrypt';

import { AppModule } from './app.module';
import { UsersService } from './users/users.service';

const ensureSeedAdmin = async (config: ConfigService, users: UsersService): Promise<void> => {
  const email = (config.get<string>('ADMIN_EMAIL') ?? 'admin@prestamossecure.com').trim().toLowerCase();
  const password = config.get<string>('ADMIN_PASSWORD') ?? 'Admin@2025!Seguro';
  const passwordHashEnv = config.get<string>('ADMIN_PASSWORD_HASH');

  const passwordHash = passwordHashEnv ?? (password ? await bcrypt.hash(password, 12) : undefined);

  const existing = await users.findByEmailNormalized(email);
  if (existing) {
    // Force unlock for dev convenience
    if (passwordHash) {
      Logger.log(`Admin exists. Unlocking and resetting password for: ${email}`);
      await users.forceUnlockAdmin(existing.id, passwordHash);
    } else {
      Logger.log(`Admin exists. Unlocking (no password reset) for: ${email}`);
      await users.forceUnlockAdmin(existing.id);
    }
    return;
  }

  if (!password && !passwordHashEnv) {
    Logger.warn('ADMIN_EMAIL not found in DB and no ADMIN_PASSWORD/ADMIN_PASSWORD_HASH provided. Skipping admin seed.');
    return;
  }

  await users.createAdmin({ email, passwordHash: passwordHash!, isDeletable: false });
  Logger.log(`Admin user seeded: ${email}`);
};

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const usersService = app.get(UsersService);

  const isProd = configService.get<string>('NODE_ENV') === 'production';
  const levelKey = (configService.get<string>('LOG_LEVEL') ?? (isProd ? 'info' : 'debug')).toLowerCase();
  const levelMap: Record<string, LogLevel[]> = {
    error: ['error'],
    warn: ['error', 'warn'],
    info: ['error', 'warn', 'log'],
    debug: ['error', 'warn', 'log', 'debug'],
    verbose: ['error', 'warn', 'log', 'debug', 'verbose'],
  };
  app.useLogger(levelMap[levelKey] ?? levelMap[isProd ? 'info' : 'debug']);

  const corsEnv = configService.get<string>('CORS_ORIGINS');
  const corsOrigins = (corsEnv?.split(',').map((o) => o.trim()).filter(Boolean) ?? []).length
    ? corsEnv?.split(',').map((o) => o.trim()).filter(Boolean)
    : ['http://localhost:5173', 'http://localhost:5174', 'http://172.20.10.12:5173'];

  app.enableCors({
    origin: corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-device-id'],
    credentials: true,
  });

  app.use(helmet());

  app.setGlobalPrefix('api');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      validationError: { target: false },
    }),
  );

  app.enableShutdownHooks();

  await ensureSeedAdmin(configService, usersService);

  const port = configService.get<number>('PORT') ?? 3000;
  await app.listen(port, '0.0.0.0');
  Logger.log(`API running on http://0.0.0.0:${port}`);
}

void bootstrap();
