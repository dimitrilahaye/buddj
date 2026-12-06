import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsYearlyColumns1796500000000 implements MigrationInterface {
    name = 'AddIsYearlyColumns1796500000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "weekly_budgets" ADD "is_yearly" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "outflows" ADD "is_yearly" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "outflows" DROP COLUMN "is_yearly"`);
        await queryRunner.query(`ALTER TABLE "weekly_budgets" DROP COLUMN "is_yearly"`);
    }

}
