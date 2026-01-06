import { MigrationInterface, QueryRunner } from 'typeorm';
import * as bcrypt from 'bcrypt';

export class AddAuthHardening1702747000002 implements MigrationInterface {
  name = 'AddAuthHardening1702747000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN "mustChangePassword" boolean NOT NULL DEFAULT false');
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN "passwordUpdatedAt" TIMESTAMPTZ');
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN "isDeletable" boolean NOT NULL DEFAULT true');
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN "failedLoginAttempts" integer NOT NULL DEFAULT 0');
    await queryRunner.query('ALTER TABLE "users" ADD COLUMN "lockedUntil" TIMESTAMPTZ');
    await queryRunner.query('CREATE UNIQUE INDEX IF NOT EXISTS "uq_users_email_ci" ON "users" (LOWER("email"))');

    await queryRunner.query(`
      CREATE TABLE "activation_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tokenHash" text NOT NULL,
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "usedAt" TIMESTAMP WITH TIME ZONE,
        "userId" uuid NOT NULL,
        CONSTRAINT "PK_activation_tokens_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_activation_tokens_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_activation_tokens_user_expires" ON "activation_tokens" ("userId", "expiresAt")',
    );

    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "tokenHash" text NOT NULL,
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "revoked" boolean NOT NULL DEFAULT false,
        "userId" uuid NOT NULL,
        CONSTRAINT "PK_refresh_tokens_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_refresh_tokens_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_refresh_tokens_user_expires" ON "refresh_tokens" ("userId", "expiresAt")',
    );

    const adminEmail = 'admin@tuempresa.com';
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash('Admin@2025!Seguro', saltRounds);
    await queryRunner.query(
      `INSERT INTO "users" ("email", "passwordHash", "role", "isActive", "mustChangePassword", "passwordUpdatedAt", "isDeletable", "failedLoginAttempts", "lockedUntil", "deviceBinding")
       SELECT $1::varchar(320), $2::varchar(120), 'admin'::"users_role_enum", true, true, NULL, false, 0, NULL, NULL
       WHERE NOT EXISTS (SELECT 1 FROM "users" WHERE LOWER("email") = LOWER($1))`,
      [adminEmail, passwordHash],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_refresh_tokens_user_expires"');
    await queryRunner.query('DROP TABLE IF EXISTS "refresh_tokens"');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_activation_tokens_user_expires"');
    await queryRunner.query('DROP TABLE IF EXISTS "activation_tokens"');
    await queryRunner.query('DROP INDEX IF EXISTS "uq_users_email_ci"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "lockedUntil"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "failedLoginAttempts"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "isDeletable"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "passwordUpdatedAt"');
    await queryRunner.query('ALTER TABLE "users" DROP COLUMN IF EXISTS "mustChangePassword"');
  }
}
