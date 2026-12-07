import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * A quantidade de fotos deixou de ser configurada no produto: o personalizador
 * usa a quantidade de unidades comprada.
 */
export class RemoveProductCustomizableSlots1797200000000
  implements MigrationInterface
{
  name = 'RemoveProductCustomizableSlots1797200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" DROP COLUMN IF EXISTS "customizableSlots"`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "customizableSlots" integer`,
    );
  }
}
