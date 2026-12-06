import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOverviewSimulationsTable1796700000000
  implements MigrationInterface
{
  name = "AddOverviewSimulationsTable1796700000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "overview_simulations" ("id" uuid NOT NULL, "name" character varying NOT NULL, "salary" numeric NOT NULL, "template_name" character varying, "lines" jsonb NOT NULL DEFAULT '[]', "exclusions" jsonb NOT NULL DEFAULT '[]', "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_overview_simulations_id" PRIMARY KEY ("id"))`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "overview_simulations"`);
  }
}
