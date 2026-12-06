import { MigrationInterface, QueryRunner } from "typeorm";

export class SingleDefaultMonthlyTemplate1796600000000
  implements MigrationInterface
{
  name = "SingleDefaultMonthlyTemplate1796600000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Si plusieurs templates sont marqués par défaut, on garde le premier par ordre alphabétique.
    await queryRunner.query(`
      UPDATE "monthly_templates" SET "is_default" = false
      WHERE "is_default" = true
        AND "id" <> (
          SELECT "id" FROM "monthly_templates"
          WHERE "is_default" = true
          ORDER BY "name", "id"
          LIMIT 1
        )
    `);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_monthly_templates_single_default" ON "monthly_templates" ("is_default") WHERE "is_default" = true`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX "UQ_monthly_templates_single_default"`
    );
  }
}
