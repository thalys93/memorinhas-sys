import { MigrationInterface, QueryRunner } from 'typeorm';

type ColumnRow = { column_name: string };
type ConstraintRow = { conname: string };

/**
 * Reconcilia o banco que já rodou a primeira versão de
 * `CreateProductPriceTiers1796800000000` (faixas por preço unitário) com o
 * modelo atual (pacotes com preço fechado + composição no pedido).
 *
 * Idempotente: pode rodar em bancos antigos e em bancos criados do zero.
 */
export class PackagePricingMixed1797100000000 implements MigrationInterface {
  name = 'PackagePricingMixed1797100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const columns: ColumnRow[] = await queryRunner.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'product_price_tiers'`,
    );
    const names = new Set(columns.map((column) => column.column_name));

    const renamingQuantity = names.has('min_quantity') && !names.has('quantity');
    const renamingPrice = names.has('unit_price') && !names.has('total_price');

    if (renamingQuantity) {
      await queryRunner.query(
        `ALTER TABLE "product_price_tiers" RENAME COLUMN "min_quantity" TO "quantity"`,
      );
    }

    if (renamingPrice) {
      await queryRunner.query(
        `ALTER TABLE "product_price_tiers" RENAME COLUMN "unit_price" TO "total_price"`,
      );
    }

    // No modelo antigo o valor era preço por unidade; no novo é o total do
    // pacote. Só converte quando as duas colunas antigas existiam.
    if (renamingQuantity && renamingPrice) {
      await queryRunner.query(
        `UPDATE "product_price_tiers" SET "total_price" = "total_price" * "quantity"`,
      );
    }

    const constraints: ConstraintRow[] = await queryRunner.query(
      `SELECT conname FROM pg_constraint WHERE conrelid = 'product_price_tiers'::regclass`,
    );
    const constraintNames = new Set(constraints.map((row) => row.conname));

    if (
      constraintNames.has('UQ_product_price_tiers_product_min_quantity') &&
      !constraintNames.has('UQ_product_price_tiers_product_quantity')
    ) {
      await queryRunner.query(
        `ALTER TABLE "product_price_tiers" RENAME CONSTRAINT "UQ_product_price_tiers_product_min_quantity" TO "UQ_product_price_tiers_product_quantity"`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "package_quantity" integer NOT NULL DEFAULT '1'`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "package_count" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "loose_quantity" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "line_total" numeric(10,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "original_line_total" numeric(10,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "package_label" character varying(60)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "package_label"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "original_line_total"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "line_total"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "loose_quantity"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "package_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "order_items" DROP COLUMN IF EXISTS "package_quantity"`,
    );

    const columns: ColumnRow[] = await queryRunner.query(
      `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'product_price_tiers'`,
    );
    const names = new Set(columns.map((column) => column.column_name));

    if (names.has('quantity') && !names.has('min_quantity')) {
      await queryRunner.query(
        `UPDATE "product_price_tiers" SET "total_price" = ROUND("total_price" / NULLIF("quantity", 0), 2)`,
      );
      await queryRunner.query(
        `ALTER TABLE "product_price_tiers" RENAME COLUMN "quantity" TO "min_quantity"`,
      );
    }

    if (names.has('total_price') && !names.has('unit_price')) {
      await queryRunner.query(
        `ALTER TABLE "product_price_tiers" RENAME COLUMN "total_price" TO "unit_price"`,
      );
    }

    const constraints: ConstraintRow[] = await queryRunner.query(
      `SELECT conname FROM pg_constraint WHERE conrelid = 'product_price_tiers'::regclass`,
    );
    const constraintNames = new Set(constraints.map((row) => row.conname));

    if (
      constraintNames.has('UQ_product_price_tiers_product_quantity') &&
      !constraintNames.has('UQ_product_price_tiers_product_min_quantity')
    ) {
      await queryRunner.query(
        `ALTER TABLE "product_price_tiers" RENAME CONSTRAINT "UQ_product_price_tiers_product_quantity" TO "UQ_product_price_tiers_product_min_quantity"`,
      );
    }
  }
}
