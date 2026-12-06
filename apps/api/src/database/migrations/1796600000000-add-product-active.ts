import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductActive1796600000000 implements MigrationInterface {
  name = 'AddProductActive1796600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" ADD "active" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "active"`);
  }
}
