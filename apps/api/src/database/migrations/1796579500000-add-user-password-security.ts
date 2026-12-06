import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A entidade User possui colunas de segurança de senha que não existiam na
 * migration inicial. Esta migration precisa rodar ANTES do seed, pois o seed
 * utiliza os repositórios TypeORM (que consultam todas as colunas da entidade).
 *
 * `IF NOT EXISTS` mantém a migration segura em bancos onde as colunas já foram
 * criadas por uma execução anterior.
 */
export class AddUserPasswordSecurity1796579500000
  implements MigrationInterface
{
  name = 'AddUserPasswordSecurity1796579500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "mustChangePassword" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "recoverTokenExpiresAt" TIMESTAMP`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "recoverTokenAttempts" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN IF EXISTS "recoverTokenAttempts"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN IF EXISTS "recoverTokenExpiresAt"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user" DROP COLUMN IF EXISTS "mustChangePassword"`,
    );
  }
}
