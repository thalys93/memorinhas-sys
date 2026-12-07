import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeliveryDeadlineField1797000000000
  implements MigrationInterface
{
  name = 'AddDeliveryDeadlineField1797000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "product_attribute_fields" ADD "highlight" boolean NOT NULL DEFAULT false`,
    );
    await queryRunner.query(
      `INSERT INTO "product_attribute_fields" ("name", "type", "options", "active", "sort_order", "highlight") VALUES ('Prazo de entrega', 'text', '[]', true, 8, true) ON CONFLICT ("name") DO NOTHING`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "product_attribute_fields" WHERE "name" = 'Prazo de entrega'`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_attribute_fields" DROP COLUMN "highlight"`,
    );
  }
}
