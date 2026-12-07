import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOgImageUrlToProducts1798000000000
  implements MigrationInterface
{
  name = 'AddOgImageUrlToProducts1798000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" ADD "og_image_url" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" DROP COLUMN "og_image_url"`,
    );
  }
}
