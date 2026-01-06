import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, QueryRunner } from 'typeorm';

import { AuditLog } from '../audit/audit-log.entity';

@Injectable()
export class HealthService implements OnModuleInit {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.runStartupChecks();
  }

  async ping(): Promise<void> {
    await this.verifyConnection();
  }

  getDatabaseName(): string {
    return this.configService.get<string>('DB_NAME') ?? 'prestamo_app';
  }

  private logDbConfig(): void {
    const host = this.configService.get<string>('DB_HOST');
    const port = this.configService.get<string>('DB_PORT');
    const dbName = this.configService.get<string>('DB_NAME');
    const user = this.configService.get<string>('DB_USER');
    const ssl = this.configService.get<string>('DB_SSL');

    this.logger.log(
      `🟢 DB config -> host=${host ?? 'localhost'} port=${port ?? '5432'} db=${dbName ?? 'unknown'} user=${user ?? 'unknown'} ssl=${ssl ?? 'false'}`,
    );
  }

  private async runStartupChecks(): Promise<void> {
    this.logDbConfig();
    await this.verifyConnection();
    await this.testWriteAndRead();
    await this.testTransactionRollback();
  }

  private async verifyConnection(): Promise<void> {
    try {
      await this.dataSource.query('SELECT 1');
      this.logger.log('✅ Conexión a PostgreSQL exitosa');
    } catch (error) {
      this.logger.error('🔴 Error al conectar con PostgreSQL', error instanceof Error ? error.stack : error);
      throw error;
    }
  }

  private async testWriteAndRead(): Promise<void> {
    const repository = this.dataSource.getRepository(AuditLog);
    const marker = `health-${Date.now()}`;

    try {
      await repository.insert({
        actorId: 'health-check',
        role: 'system',
        action: 'health_insert',
        entity: 'health',
        entityId: marker,
        metadata: { source: 'healthcheck' },
      });
      this.logger.log('🔵 Insert de prueba ejecutado');

      const record = await repository.findOne({ where: { entityId: marker } });
      if (!record) {
        throw new Error('No se pudo verificar el insert de prueba');
      }
      this.logger.log('🔵 Lectura posterior al insert confirmada');
    } catch (error) {
      this.logger.error('🔴 Error en prueba de escritura/lectura', error instanceof Error ? error.stack : error);
      throw error;
    }
  }

  private async testTransactionRollback(): Promise<void> {
    const repository = this.dataSource.getRepository(AuditLog);
    const marker = `health-tx-${Date.now()}`;
    const queryRunner: QueryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();
    this.logger.log('🟡 Iniciando transacción de prueba');

    try {
      await queryRunner.manager.getRepository(AuditLog).insert({
        actorId: 'health-check',
        role: 'system',
        action: 'health_tx_insert',
        entity: 'health',
        entityId: marker,
        metadata: { source: 'healthcheck', mode: 'tx' },
      });

      throw new Error('Fallo forzado para probar rollback');
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.log('🟡 Rollback ejecutado correctamente');

      const exists = await repository.findOne({ where: { entityId: marker } });
      if (exists) {
        throw new Error('Rollback falló: el registro de prueba persiste');
      }

      if (error instanceof Error) {
        this.logger.log(`🔵 Transacción revertida tras error controlado: ${error.message}`);
      } else {
        this.logger.log('🔵 Transacción revertida tras error controlado');
      }
    } finally {
      await queryRunner.release();
    }
  }
}
