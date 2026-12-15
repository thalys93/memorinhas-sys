import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEmailMessaging1798300000000 implements MigrationInterface {
  name = 'CreateEmailMessaging1798300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "email_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" character varying(80) NOT NULL, "name" character varying(120) NOT NULL, "description" text NOT NULL DEFAULT '', "subject" character varying(255) NOT NULL, "body" text NOT NULL, "variables" jsonb NOT NULL DEFAULT '[]', "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_email_templates" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_email_templates_key" ON "email_templates" ("key")`,
    );

    await queryRunner.query(
      `CREATE TABLE "email_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "recipient" character varying(255) NOT NULL, "subject" character varying(255) NOT NULL, "template_key" character varying(80), "status" character varying(20) NOT NULL DEFAULT 'sent', "driver" character varying(20) NOT NULL DEFAULT '', "error" text, "preview_url" text, "html" text, "order_id" uuid, "is_test" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_email_logs" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_email_logs_recipient" ON "email_logs" ("recipient")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_email_logs_template_key" ON "email_logs" ("template_key")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_email_logs_status" ON "email_logs" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_email_logs_order_id" ON "email_logs" ("order_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_email_logs_created_at" ON "email_logs" ("created_at")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_email_logs_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_email_logs_order_id"`);
    await queryRunner.query(`DROP INDEX "IDX_email_logs_status"`);
    await queryRunner.query(`DROP INDEX "IDX_email_logs_template_key"`);
    await queryRunner.query(`DROP INDEX "IDX_email_logs_recipient"`);
    await queryRunner.query(`DROP TABLE "email_logs"`);
    await queryRunner.query(`DROP INDEX "IDX_email_templates_key"`);
    await queryRunner.query(`DROP TABLE "email_templates"`);
  }
}
