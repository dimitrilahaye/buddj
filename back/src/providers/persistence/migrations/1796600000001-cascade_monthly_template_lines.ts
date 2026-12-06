import { MigrationInterface, QueryRunner } from "typeorm";

export class CascadeMonthlyTemplateLines1796600000001
  implements MigrationInterface
{
  name = "CascadeMonthlyTemplateLines1796600000001";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "monthly_outflow_templates" WHERE "monthly_template_id" NOT IN (SELECT "id" FROM "monthly_templates")`
    );
    await queryRunner.query(
      `DELETE FROM "monthly_budget_templates" WHERE "monthly_template_id" NOT IN (SELECT "id" FROM "monthly_templates")`
    );
    await queryRunner.query(
      `ALTER TABLE "monthly_outflow_templates" ADD CONSTRAINT "FK_monthly_outflow_templates_monthly_template_id" FOREIGN KEY ("monthly_template_id") REFERENCES "monthly_templates"("id") ON DELETE CASCADE`
    );
    await queryRunner.query(
      `ALTER TABLE "monthly_budget_templates" ADD CONSTRAINT "FK_monthly_budget_templates_monthly_template_id" FOREIGN KEY ("monthly_template_id") REFERENCES "monthly_templates"("id") ON DELETE CASCADE`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "monthly_budget_templates" DROP CONSTRAINT "FK_monthly_budget_templates_monthly_template_id"`
    );
    await queryRunner.query(
      `ALTER TABLE "monthly_outflow_templates" DROP CONSTRAINT "FK_monthly_outflow_templates_monthly_template_id"`
    );
  }
}
