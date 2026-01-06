import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCriticalIndexes1702740000001 implements MigrationInterface {
  name = 'AddCriticalIndexes1702740000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "idx_payments_lender_created" ON "payments" ("lenderId", "createdAt")',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "idx_loans_lender_status" ON "loans" ("lenderId", "status")',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "idx_loans_client_status" ON "loans" ("clientId", "status")',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "idx_daily_closures_lender_date" ON "daily_closures" ("lenderId", "date")',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS "idx_daily_closures_lender_date"');
    await queryRunner.query('DROP INDEX IF EXISTS "idx_loans_client_status"');
    await queryRunner.query('DROP INDEX IF EXISTS "idx_loans_lender_status"');
    await queryRunner.query('DROP INDEX IF EXISTS "idx_payments_lender_created"');
  }
}
