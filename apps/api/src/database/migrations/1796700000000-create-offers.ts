import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOffers1796700000000 implements MigrationInterface {
  name = 'CreateOffers1796700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "offers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" text NOT NULL, "discount_percent" numeric(5,2) NOT NULL, "starts_at" TIMESTAMP, "ends_at" TIMESTAMP, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "storeId" uuid NOT NULL, CONSTRAINT "PK_offers" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "offer_products" ("offerId" uuid NOT NULL, "productId" uuid NOT NULL, CONSTRAINT "PK_offer_products" PRIMARY KEY ("offerId", "productId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_offer_products_offer" ON "offer_products" ("offerId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_offer_products_product" ON "offer_products" ("productId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" ADD CONSTRAINT "FK_offers_store" FOREIGN KEY ("storeId") REFERENCES "stores"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "offer_products" ADD CONSTRAINT "FK_offer_products_offer" FOREIGN KEY ("offerId") REFERENCES "offers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "offer_products" ADD CONSTRAINT "FK_offer_products_product" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD "original_unit_value" numeric(10,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD "discount_percent" numeric(5,2)`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD "offer_name" character varying(120)`,
    );
    await queryRunner.query(
      `ALTER TABLE "orders" ADD "discount_amount" numeric(10,2) NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "orders" DROP COLUMN "discount_amount"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN "offer_name"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN "discount_percent"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN "original_unit_value"`,
    );
    await queryRunner.query(
      `ALTER TABLE "offer_products" DROP CONSTRAINT "FK_offer_products_product"`,
    );
    await queryRunner.query(
      `ALTER TABLE "offer_products" DROP CONSTRAINT "FK_offer_products_offer"`,
    );
    await queryRunner.query(
      `ALTER TABLE "offers" DROP CONSTRAINT "FK_offers_store"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_offer_products_product"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_offer_products_offer"`,
    );
    await queryRunner.query(`DROP TABLE "offer_products"`);
    await queryRunner.query(`DROP TABLE "offers"`);
  }
}
