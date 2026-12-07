import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateProductPriceTiers1796800000000
  implements MigrationInterface
{
  name = 'CreateProductPriceTiers1796800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "product_price_tiers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "min_quantity" integer NOT NULL, "unit_price" numeric(10,2) NOT NULL, "label" character varying(60), "sort_order" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "productId" uuid NOT NULL, CONSTRAINT "PK_product_price_tiers" PRIMARY KEY ("id"), CONSTRAINT "UQ_product_price_tiers_product_min_quantity" UNIQUE ("productId", "min_quantity"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "product_price_tiers" ADD CONSTRAINT "FK_product_price_tiers_product" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "product_price_tiers" DROP CONSTRAINT "FK_product_price_tiers_product"`,
    );
    await queryRunner.query(`DROP TABLE "product_price_tiers"`);
  }
}
