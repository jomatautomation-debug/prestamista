import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UsersModule } from '../users/users.module';
import { AuditModule } from '../audit/audit.module';
import { StorageModule } from '../storage/storage.module';
import { ActivationToken } from './activation-token.entity';
import { RefreshToken } from './refresh-token.entity';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AdminLendersController } from './admin-lenders.controller';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    ConfigModule,
    UsersModule,
    AuditModule,
    StorageModule,
    PassportModule,
    TypeOrmModule.forFeature([RefreshToken, ActivationToken]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const accessSecret = config.get<string>('JWT_ACCESS_SECRET');
        const accessExpiresIn = config.get<string>('JWT_ACCESS_EXPIRES_IN');
        if (!accessSecret) {
          throw new Error('JWT_ACCESS_SECRET is missing');
        }
        if (!accessExpiresIn) {
          throw new Error('JWT_ACCESS_EXPIRES_IN is missing');
        }
        return {
          secret: accessSecret,
          signOptions: { expiresIn: accessExpiresIn },
        };
      },
    }),
  ],
  providers: [AuthService, JwtStrategy],
  controllers: [AuthController, AdminLendersController],
})
export class AuthModule {}
