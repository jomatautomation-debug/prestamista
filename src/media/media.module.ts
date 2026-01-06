import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuditLog } from '../audit/audit-log.entity';
import { AuditService } from '../audit/audit.service';
import { StorageModule } from '../storage/storage.module';
import { MediaController } from './media.controller';
import { MediaService } from './media.service';

@Module({
  imports: [ConfigModule, StorageModule, TypeOrmModule.forFeature([AuditLog])],
  controllers: [MediaController],
  providers: [MediaService, AuditService],
})
export class MediaModule {}
