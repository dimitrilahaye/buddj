import { MigrationInterface, QueryRunner } from "typeorm";

/** Incrémentée à chaque déconnexion : tout cookie portant une version plus ancienne est refusé. */
export class AddUsersSessionVersion1796800000001 implements MigrationInterface {
  name = "AddUsersSessionVersion1796800000001";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "session_version" integer NOT NULL DEFAULT 0`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "session_version"`);
  }
}
