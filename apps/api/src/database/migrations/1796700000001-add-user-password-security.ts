import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserPasswordSecurity1796700000001
  implements MigrationInterface
{
  name = 'AddUserPasswordSecurity1796700000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD "mustChangePassword" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "recoverTokenExpiresAt" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD "recoverTokenAttempts" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "recoverTokenAttempts"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "recoverTokenExpiresAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN "mustChangePassword"`,
    );
  }
}
