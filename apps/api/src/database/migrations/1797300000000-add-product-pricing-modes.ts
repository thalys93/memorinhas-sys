import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProductPricingModes1797300000000
  implements MigrationInterface
{
  name = 'AddProductPricingModes1797300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."products_pricing_mode_enum" AS ENUM('unit', 'packages', 'ranges')`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD "pricing_mode" "public"."products_pricing_mode_enum" NOT NULL DEFAULT 'unit'`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD "units_per_item" integer`,
    );
    await queryRunner.query(
      `UPDATE "products" SET "pricing_mode" = 'packages' WHERE EXISTS (SELECT 1 FROM "product_price_tiers" tier WHERE tier."productId" = "products"."id")`,
    );
    await queryRunner.query(
      `CREATE TABLE "product_quantity_ranges" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "min_quantity" integer NOT NULL, "max_quantity" integer, "unit_price" numeric(10,2) NOT NULL, "sort_order" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "productId" uuid NOT NULL, CONSTRAINT "UQ_product_quantity_ranges_product_min" UNIQUE ("productId", "min_quantity"), CONSTRAINT "PK_product_quantity_ranges" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_quantity_ranges" ADD CONSTRAINT "FK_product_quantity_ranges_product" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD "units_per_item" integer NOT NULL DEFAULT '1'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN "units_per_item"`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_quantity_ranges" DROP CONSTRAINT "FK_product_quantity_ranges_product"`,
    );
    await queryRunner.query(`DROP TABLE "product_quantity_ranges"`);
    await queryRunner.query(
      `ALTER TABLE "products" DROP COLUMN "units_per_item"`,
    );
    await queryRunner.query(`ALTER TABLE "products" DROP COLUMN "pricing_mode"`);
    await queryRunner.query(
      `DROP TYPE "public"."products_pricing_mode_enum"`,
    );
  }
}
