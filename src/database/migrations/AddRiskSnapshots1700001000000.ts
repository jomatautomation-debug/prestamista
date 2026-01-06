import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRiskSnapshots1700001000000 implements MigrationInterface {
  name = 'AddRiskSnapshots1700001000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "client_risk_snapshots" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "calculatedAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "clientId" uuid NOT NULL,
        "score" numeric(5,2) NOT NULL,
        "category" varchar(16) NOT NULL,
        "onTimeRatio" numeric(6,4),
        "diasMora12m" integer,
        "freqAtrasos90d" numeric(6,4),
        "pendRatio" numeric(10,4),
        "signals" jsonb,
        "reasonCodes" jsonb,
        CONSTRAINT "PK_client_risk_snapshots_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_risk_client" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "CK_risk_category" CHECK ("category" in ('confiable','riesgoso','no_elegible'))
      )
    `);

    await queryRunner.query('CREATE INDEX "IDX_risk_client" ON "client_risk_snapshots" ("clientId")');
    await queryRunner.query('CREATE INDEX "IDX_risk_calculatedAt" ON "client_risk_snapshots" ("calculatedAt")');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_risk_calculatedAt"');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_risk_client"');
    await queryRunner.query('DROP TABLE IF EXISTS "client_risk_snapshots"');
  }
}
