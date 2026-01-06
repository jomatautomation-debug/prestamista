import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixClientPhonePrimary1734490000001 implements MigrationInterface {
  name = 'FixClientPhonePrimary1734490000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
DO $$
BEGIN
  -- Ensure the camelCase column exists (older DBs may still have "phone")
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'clients'
      AND lower(column_name) = 'phoneprimary'
  ) THEN
    ALTER TABLE "clients" ADD COLUMN "phonePrimary" character varying(32);
  END IF;

  -- Backfill from legacy column if it is still present
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'clients'
      AND lower(column_name) = 'phone'
  ) THEN
    UPDATE "clients" SET "phonePrimary" = COALESCE("phonePrimary", "phone");
  END IF;

  -- Prevent nulls before enforcing constraint
  UPDATE "clients" SET "phonePrimary" = '' WHERE "phonePrimary" IS NULL;
  ALTER TABLE "clients" ALTER COLUMN "phonePrimary" SET NOT NULL;

  -- Drop legacy unique constraint on phone if it exists
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UQ_clients_phone') THEN
    ALTER TABLE "clients" DROP CONSTRAINT "UQ_clients_phone";
  END IF;

  -- Ensure unique constraint on the new column
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UQ_clients_phonePrimary') THEN
    ALTER TABLE "clients" ADD CONSTRAINT "UQ_clients_phonePrimary" UNIQUE ("phonePrimary");
  END IF;
END
$$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'UQ_clients_phonePrimary') THEN
    ALTER TABLE "clients" DROP CONSTRAINT "UQ_clients_phonePrimary";
  END IF;
END
$$;
    `);
  }
}
