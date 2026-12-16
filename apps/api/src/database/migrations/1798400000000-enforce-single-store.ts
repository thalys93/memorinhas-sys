import { MigrationInterface, QueryRunner } from 'typeorm';

interface StoreRow {
  id: string;
  brand_url: string;
  created_at: Date;
}

/**
 * ADR-001: uma instalação tem exatamente uma loja.
 *
 * O índice único em uma expressão constante impede uma segunda linha em
 * `stores`. Se a base já tiver mais de uma loja, a migration falha com a lista
 * para que a duplicata seja resolvida manualmente antes do deploy.
 */
export class EnforceSingleStore1798400000000 implements MigrationInterface {
  name = 'EnforceSingleStore1798400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const stores: StoreRow[] = await queryRunner.query(
      `SELECT "id", "brand_url", "created_at" FROM "stores" ORDER BY "created_at" ASC`,
    );

    if (stores.length > 1) {
      const found = stores
        .map((store) => `${store.id} (${store.brand_url})`)
        .join(', ');
      throw new Error(
        `EnforceSingleStore: ${stores.length} lojas encontradas em "stores": ${found}. ` +
          'A instalação deve ter exatamente uma loja; remova as duplicatas antes de rodar esta migration.',
      );
    }

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_stores_single_row" ON "stores" ((true))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "UQ_stores_single_row"`);
  }
}
