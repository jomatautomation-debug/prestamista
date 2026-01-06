import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1700000000000 implements MigrationInterface {
  name = 'InitialSchema1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'lender')`);
    await queryRunner.query(`CREATE TABLE "users" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "email" character varying(320) NOT NULL,
      "passwordHash" character varying(120) NOT NULL,
      "role" "public"."users_role_enum" NOT NULL DEFAULT 'lender',
      "deviceBinding" character varying(64),
      "isActive" boolean NOT NULL DEFAULT true,
      CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
      CONSTRAINT "UQ_users_email" UNIQUE ("email")
    )`);

    await queryRunner.query(`CREATE TABLE "clients" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "fullName" character varying(240) NOT NULL,
      "nationalId" character varying(32) NOT NULL,
      "phone" character varying(32) NOT NULL,
      "reference" character varying(240) NOT NULL,
      "addressText" character varying(320) NOT NULL,
      "latitude" numeric(10,6) NOT NULL,
      "longitude" numeric(10,6) NOT NULL,
      "geohash" character varying(16) NOT NULL,
      "clientPhotoUrl" character varying(512) NOT NULL,
      "clientPhotoMime" character varying(64) NOT NULL,
      "clientPhotoSize" integer NOT NULL,
      "clientPhotoChecksum" character varying(128) NOT NULL,
      "clientPhotoCapturedAt" TIMESTAMP WITH TIME ZONE NOT NULL,
      "housePhotoUrl" character varying(512) NOT NULL,
      "housePhotoMime" character varying(64) NOT NULL,
      "housePhotoSize" integer NOT NULL,
      "housePhotoChecksum" character varying(128) NOT NULL,
      "housePhotoCapturedAt" TIMESTAMP WITH TIME ZONE NOT NULL,
      "status" character varying(32) NOT NULL DEFAULT 'active',
      "blacklistFlag" boolean NOT NULL DEFAULT false,
      "createdById" uuid NOT NULL,
      CONSTRAINT "PK_clients_id" PRIMARY KEY ("id"),
      CONSTRAINT "UQ_clients_nationalId" UNIQUE ("nationalId"),
      CONSTRAINT "UQ_clients_phone" UNIQUE ("phone"),
      CONSTRAINT "CK_clients_fullName_no_digits" CHECK ("fullName" !~ '[0-9]'),
      CONSTRAINT "CK_clients_latitude_range" CHECK ("latitude" >= -90 AND "latitude" <= 90),
      CONSTRAINT "CK_clients_longitude_range" CHECK ("longitude" >= -180 AND "longitude" <= 180),
      CONSTRAINT "CK_clients_latlon_not_zero" CHECK (NOT ("latitude" = 0 AND "longitude" = 0)),
      CONSTRAINT "FK_clients_createdBy" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    )`);

    await queryRunner.query('CREATE INDEX "IDX_clients_geohash" ON "clients" ("geohash")');

    await queryRunner.query(`CREATE TABLE "loans" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "principal" numeric(12,2) NOT NULL,
      "totalDue" numeric(12,2) NOT NULL,
      "installmentAmount" numeric(12,2) NOT NULL,
      "installments" integer NOT NULL,
      "interestMode" character varying(16) NOT NULL,
      "interestRate" numeric(8,4) NOT NULL,
      "penaltyRate" numeric(8,4) NOT NULL,
      "schedule" jsonb NOT NULL,
      "rulesApplied" jsonb NOT NULL,
      "scoreSnapshot" numeric(6,2),
      "startDate" TIMESTAMP WITH TIME ZONE NOT NULL,
      "status" character varying(32) NOT NULL DEFAULT 'active',
      "deviceId" character varying(64),
      "clientId" uuid NOT NULL,
      "lenderId" uuid NOT NULL,
      CONSTRAINT "PK_loans_id" PRIMARY KEY ("id"),
      CONSTRAINT "CK_loans_interest_mode" CHECK ("interestMode" in ('daily','weekly','fixed')),
      CONSTRAINT "CK_loans_status" CHECK ("status" in ('pending','active','closed','defaulted')),
      CONSTRAINT "FK_loans_client" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
      CONSTRAINT "FK_loans_lender" FOREIGN KEY ("lenderId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    )`);

    await queryRunner.query(
      "CREATE UNIQUE INDEX \"UQ_loans_client_active\" ON \"loans\" (\"clientId\") WHERE status IN ('active','pending')",
    );

    await queryRunner.query(`CREATE TABLE "payments" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "amount" numeric(12,2) NOT NULL,
      "status" character varying(16) NOT NULL,
      "method" character varying(32) NOT NULL,
      "reason" character varying(64),
      "latitude" numeric(10,6) NOT NULL,
      "longitude" numeric(10,6) NOT NULL,
      "gpsHash" character varying(64) NOT NULL,
      "evidenceVideoUrl" character varying(512),
      "evidenceVideoMime" character varying(64),
      "evidenceVideoSize" integer,
      "evidenceVideoChecksum" character varying(128),
      "evidenceVideoCapturedAt" TIMESTAMP WITH TIME ZONE,
      "deviceId" character varying(64) NOT NULL,
      "loanId" uuid NOT NULL,
      "lenderId" uuid NOT NULL,
      CONSTRAINT "PK_payments_id" PRIMARY KEY ("id"),
      CONSTRAINT "CK_payments_status" CHECK ("status" in ('paid','missed')),
      CONSTRAINT "CK_payments_amount_positive" CHECK ("amount" >= 0),
      CONSTRAINT "FK_payments_loan" FOREIGN KEY ("loanId") REFERENCES "loans"("id") ON DELETE NO ACTION ON UPDATE NO ACTION,
      CONSTRAINT "FK_payments_lender" FOREIGN KEY ("lenderId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    )`);

    await queryRunner.query(`CREATE TABLE "daily_closures" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "date" date NOT NULL,
      "totalExpected" numeric(12,2) NOT NULL,
      "totalCollected" numeric(12,2) NOT NULL,
      "paymentsCount" integer NOT NULL,
      "missedCount" integer NOT NULL,
      "difference" numeric(12,2) NOT NULL,
      "status" character varying(16) NOT NULL DEFAULT 'CLOSED',
      "deviceId" character varying(64) NOT NULL,
      "paymentIds" jsonb,
      "lenderId" uuid NOT NULL,
      CONSTRAINT "PK_daily_closures_id" PRIMARY KEY ("id"),
      CONSTRAINT "UQ_daily_closures_lender_date" UNIQUE ("lenderId", "date"),
      CONSTRAINT "CK_daily_closures_status" CHECK ("status" in ('OPEN','CLOSED')),
      CONSTRAINT "FK_daily_closures_lender" FOREIGN KEY ("lenderId") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
    )`);

    await queryRunner.query(`CREATE TABLE "audit_logs" (
      "id" uuid NOT NULL DEFAULT gen_random_uuid(),
      "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
      "actorId" character varying(64) NOT NULL,
      "role" character varying(32) NOT NULL,
      "action" character varying(64) NOT NULL,
      "entity" character varying(64) NOT NULL,
      "entityId" character varying(64) NOT NULL,
      "metadata" jsonb,
      "ip" character varying(64),
      "deviceId" character varying(64),
      "gpsHash" character varying(64),
      CONSTRAINT "PK_audit_logs_id" PRIMARY KEY ("id")
    )`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "audit_logs"');
    await queryRunner.query('DROP TABLE "daily_closures"');
    await queryRunner.query('DROP TABLE "payments"');
    await queryRunner.query('DROP TABLE "loans"');
    await queryRunner.query('DROP TABLE "clients"');
    await queryRunner.query('DROP TABLE "users"');
    await queryRunner.query('DROP TYPE "public"."users_role_enum"');
  }
}
