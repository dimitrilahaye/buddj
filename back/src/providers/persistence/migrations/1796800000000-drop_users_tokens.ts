import { MigrationInterface, QueryRunner } from "typeorm";

/** Les tokens Google ne servent plus : la colonne et son contenu disparaissent. */
export class DropUsersTokens1796800000000 implements MigrationInterface {
  name = "DropUsersTokens1796800000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "tokens"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "tokens" jsonb NOT NULL DEFAULT '{}'`
    );
  }
}
