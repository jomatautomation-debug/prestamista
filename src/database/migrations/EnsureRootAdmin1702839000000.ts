import { MigrationInterface, QueryRunner } from 'typeorm';
import * as bcrypt from 'bcrypt';

export class EnsureRootAdmin1702839000000 implements MigrationInterface {
  name = 'EnsureRootAdmin1702839000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const email = 'admin@prestamossecure.com';
    const password = 'R9$kA7!qZ@F3mT#Lw8XvP2';
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // remove any existing user with this email (case-insensitive)
    await queryRunner.query('DELETE FROM "users" WHERE LOWER("email") = LOWER($1)', [email]);

    await queryRunner.query(
      `INSERT INTO "users" (
        "email", "passwordHash", "role", "isActive", "mustChangePassword",
        "passwordUpdatedAt", "isDeletable", "failedLoginAttempts", "lockedUntil", "deviceBinding"
      ) VALUES (
        $1::varchar(320), $2::varchar(120), 'admin'::"users_role_enum", true, false,
        NOW(), false, 0, NULL, NULL
      )`,
      [email, passwordHash],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const email = 'admin@prestamossecure.com';
    await queryRunner.query('DELETE FROM "users" WHERE LOWER("email") = LOWER($1)', [email]);
  }
}
