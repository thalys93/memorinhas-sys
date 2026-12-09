import { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowNullProductValue1798100000000 implements MigrationInterface {
  name = 'AllowNullProductValue1798100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" ALTER COLUMN "value" DROP NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "products" SET "value" = 0 WHERE "value" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ALTER COLUMN "value" SET NOT NULL`,
    );
  }
}
