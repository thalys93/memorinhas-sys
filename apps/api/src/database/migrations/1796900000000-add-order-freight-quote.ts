import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrderFreightQuote1796900000000 implements MigrationInterface {
  name = 'AddOrderFreightQuote1796900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."orders_freight_type_enum" ADD VALUE IF NOT EXISTS 'quote'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."orders_freight_type_enum" RENAME TO "orders_freight_type_enum_old"`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."orders_freight_type_enum" AS ENUM('local', 'standard', 'free')`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "freight_type" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "freight_type" TYPE "public"."orders_freight_type_enum" USING "freight_type"::"text"::"public"."orders_freight_type_enum"`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ALTER COLUMN "freight_type" SET DEFAULT 'standard'`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."orders_freight_type_enum_old"`,
    );
  }
}
