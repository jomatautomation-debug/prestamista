import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSessionFieldsToRefreshTokens1723920000001 implements MigrationInterface {
    name = 'AddSessionFieldsToRefreshTokens1723920000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD "revokedAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD "deviceId" character varying(128)`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD "ip" character varying(128)`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD "userAgent" text`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD "lastUsedAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_refresh_tokens_device" ON "refresh_tokens" ("deviceId")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_refresh_tokens_device"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP COLUMN "lastUsedAt"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP COLUMN "userAgent"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP COLUMN "ip"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP COLUMN "deviceId"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP COLUMN "revokedAt"`);
    }
}
