import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Le solde actuel du compte devient un calcul du domaine :
 * solde de départ + ajustement − charges cochées − dépenses cochées (budgets masqués compris).
 * Le solde de départ des comptes existants est reconstitué à partir du solde actuel enregistré,
 * et la suppression d'un budget le masque au lieu de l'effacer.
 */
export class ComputedAccountCurrentBalance1796900000000
  implements MigrationInterface
{
  name = "ComputedAccountCurrentBalance1796900000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "weekly_budgets" ADD "is_removed" boolean NOT NULL DEFAULT false`
    );
    await queryRunner.query(
      `ALTER TABLE "accounts" ADD "balance_adjustment" numeric NOT NULL DEFAULT 0`
    );
    await queryRunner.query(`ALTER TABLE "accounts" ADD "starting_balance" numeric`);
    await queryRunner.query(`
      UPDATE "accounts" a SET "starting_balance" = a."current_balance"
        + COALESCE((SELECT SUM(o."amount") FROM "outflows" o
                    WHERE o."account_id" = a."id" AND o."is_checked"), 0)
        + COALESCE((SELECT SUM(e."amount") FROM "weekly_expenses" e
                    JOIN "weekly_budgets" w ON w."id" = e."weekly_budget_id"
                    WHERE w."account_id" = a."id" AND e."is_checked"), 0)
    `);
    await queryRunner.query(
      `ALTER TABLE "accounts" ALTER COLUMN "starting_balance" SET NOT NULL`
    );
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "current_balance"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "accounts" ADD "current_balance" numeric`);
    await queryRunner.query(`
      UPDATE "accounts" a SET "current_balance" = a."starting_balance" + a."balance_adjustment"
        - COALESCE((SELECT SUM(o."amount") FROM "outflows" o
                    WHERE o."account_id" = a."id" AND o."is_checked"), 0)
        - COALESCE((SELECT SUM(e."amount") FROM "weekly_expenses" e
                    JOIN "weekly_budgets" w ON w."id" = e."weekly_budget_id"
                    WHERE w."account_id" = a."id" AND e."is_checked"), 0)
    `);
    await queryRunner.query(
      `ALTER TABLE "accounts" ALTER COLUMN "current_balance" SET NOT NULL`
    );
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "starting_balance"`);
    await queryRunner.query(`ALTER TABLE "accounts" DROP COLUMN "balance_adjustment"`);
    await queryRunner.query(
      `DELETE FROM "weekly_budgets" WHERE "is_removed" = true`
    );
    await queryRunner.query(`ALTER TABLE "weekly_budgets" DROP COLUMN "is_removed"`);
  }
}
