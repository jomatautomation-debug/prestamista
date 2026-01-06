import { MigrationInterface, QueryRunner } from 'typeorm';

export class ClientLoanPhase21734490000000 implements MigrationInterface {
    name = 'ClientLoanPhase21734490000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
DO $$
BEGIN
    -- rename legacy columns only when present
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'phone'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'phonePrimary'
    ) THEN
        ALTER TABLE "clients" RENAME COLUMN "phone" TO "phonePrimary";
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'addressText'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'address'
    ) THEN
        ALTER TABLE "clients" RENAME COLUMN "addressText" TO "address";
    END IF;

    -- new optional columns
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'phoneSecondary'
    ) THEN
        ALTER TABLE "clients" ADD "phoneSecondary" character varying(32);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'barrio'
    ) THEN
        ALTER TABLE "clients" ADD "barrio" character varying(160) NOT NULL DEFAULT 'N/A';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'ciudad'
    ) THEN
        ALTER TABLE "clients" ADD "ciudad" character varying(160) NOT NULL DEFAULT 'N/A';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'reference'
    ) THEN
        ALTER TABLE "clients" ADD "reference" character varying(240);
    END IF;

    -- normalize reference column
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'reference'
    ) THEN
        UPDATE "clients" SET "reference" = COALESCE("reference", '');
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'reference' AND is_nullable = 'NO'
        ) THEN
            ALTER TABLE "clients" ALTER COLUMN "reference" DROP NOT NULL;
        END IF;
        IF EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'reference' AND column_default IS NOT NULL
        ) THEN
            ALTER TABLE "clients" ALTER COLUMN "reference" SET DEFAULT null;
        END IF;
    END IF;

    -- drop defaults if still present
    IF EXISTS (
        SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'phonePrimary' AND column_default IS NOT NULL
    ) THEN
        ALTER TABLE "clients" ALTER COLUMN "phonePrimary" DROP DEFAULT;
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'address' AND column_default IS NOT NULL
    ) THEN
        ALTER TABLE "clients" ALTER COLUMN "address" DROP DEFAULT;
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'barrio' AND column_default IS NOT NULL
    ) THEN
        ALTER TABLE "clients" ALTER COLUMN "barrio" DROP DEFAULT;
    END IF;
    IF EXISTS (
        SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'ciudad' AND column_default IS NOT NULL
    ) THEN
        ALTER TABLE "clients" ALTER COLUMN "ciudad" DROP DEFAULT;
    END IF;

    -- allow house photo fields to be nullable
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'housePhotoUrl' AND is_nullable = 'NO') THEN
        ALTER TABLE "clients" ALTER COLUMN "housePhotoUrl" DROP NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'housePhotoMime' AND is_nullable = 'NO') THEN
        ALTER TABLE "clients" ALTER COLUMN "housePhotoMime" DROP NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'housePhotoSize' AND is_nullable = 'NO') THEN
        ALTER TABLE "clients" ALTER COLUMN "housePhotoSize" DROP NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'housePhotoChecksum' AND is_nullable = 'NO') THEN
        ALTER TABLE "clients" ALTER COLUMN "housePhotoChecksum" DROP NOT NULL;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'clients' AND column_name = 'housePhotoCapturedAt' AND is_nullable = 'NO') THEN
        ALTER TABLE "clients" ALTER COLUMN "housePhotoCapturedAt" DROP NOT NULL;
    END IF;

    -- unique index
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

        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "housePhotoCapturedAt" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "housePhotoChecksum" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "housePhotoSize" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "housePhotoMime" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "housePhotoUrl" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "ciudad" SET DEFAULT 'N/A'`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "barrio" SET DEFAULT 'N/A'`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "address" SET DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "phonePrimary" SET DEFAULT ''`);
        await queryRunner.query(`ALTER TABLE "clients" ALTER COLUMN "reference" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "clients" DROP COLUMN "reference"`);
        await queryRunner.query(`ALTER TABLE "clients" DROP COLUMN "ciudad"`);
        await queryRunner.query(`ALTER TABLE "clients" DROP COLUMN "barrio"`);
        await queryRunner.query(`ALTER TABLE "clients" DROP COLUMN "phoneSecondary"`);
        await queryRunner.query(`ALTER TABLE "clients" RENAME COLUMN "address" TO "addressText"`);
        await queryRunner.query(`ALTER TABLE "clients" RENAME COLUMN "phonePrimary" TO "phone"`);
    }
}
