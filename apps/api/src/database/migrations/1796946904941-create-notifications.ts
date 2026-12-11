import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateNotifications1796946904941 implements MigrationInterface {
  name = 'CreateNotifications1796946904941';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" text NOT NULL, "body" text NOT NULL DEFAULT '', "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_notifications" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "notification_reads" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "read_at" TIMESTAMP NOT NULL DEFAULT now(), "userId" uuid NOT NULL, "notificationId" uuid NOT NULL, CONSTRAINT "UQ_notification_reads_user_notification" UNIQUE ("userId", "notificationId"), CONSTRAINT "PK_notification_reads" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" ADD CONSTRAINT "FK_notification_reads_user" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" ADD CONSTRAINT "FK_notification_reads_notification" FOREIGN KEY ("notificationId") REFERENCES "notifications"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "notification_reads" DROP CONSTRAINT "FK_notification_reads_notification"`,
    );
    await queryRunner.query(
      `ALTER TABLE "notification_reads" DROP CONSTRAINT "FK_notification_reads_user"`,
    );
    await queryRunner.query(`DROP TABLE "notification_reads"`);
    await queryRunner.query(`DROP TABLE "notifications"`);
  }
}
