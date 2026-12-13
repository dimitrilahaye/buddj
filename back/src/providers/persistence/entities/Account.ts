import {BaseEntity, Column, Entity, OneToMany, PrimaryGeneratedColumn} from "typeorm"
import {WeeklyBudgetDao} from "./WeeklyBudget.js";
import {OutflowDao} from "./Outflow.js";
import Account from "../../../core/models/month/account/Account.js";

@Entity({name: "accounts"})
export class AccountDao extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({type: "decimal", name: "starting_balance"})
    startingBalance: number;

    @Column({type: "decimal", name: "balance_adjustment", default: 0})
    balanceAdjustment: number;

    @OneToMany(() => OutflowDao, (outflow) => outflow.account, { eager: true, cascade: true })
    outflows: OutflowDao[];

    @OneToMany(() => WeeklyBudgetDao, (weeklyBudget) => weeklyBudget.account, { eager: true, cascade: true })
    weeklyBudgets: WeeklyBudgetDao[];

    static fromDomain(model: Account) {
        return AccountDao.create({
            id: model.id,
            startingBalance: Number(model.startingBalance),
            balanceAdjustment: Number(model.balanceAdjustment),
            outflows: model.outflows.map((outflow) => OutflowDao.fromDomain(outflow)),
            weeklyBudgets: [
                ...model.weeklyBudgets.map((weeklyBudget) => WeeklyBudgetDao.fromDomain(weeklyBudget)),
                ...model.removedWeeklyBudgets.map((weeklyBudget) => WeeklyBudgetDao.fromDomain(weeklyBudget, true)),
            ],
        });
    }

    toDomain(): Account {
        return new Account({
            id: this.id,
            startingBalance: Number(this.startingBalance),
            balanceAdjustment: Number(this.balanceAdjustment),
            outflows: this.outflows.map((outflow) => outflow.toDomain()),
            weeklyBudgets: this.weeklyBudgets
                .filter((weeklyBudget) => !weeklyBudget.isRemoved)
                .map((weeklyBudget) => weeklyBudget.toDomain()),
            removedWeeklyBudgets: this.weeklyBudgets
                .filter((weeklyBudget) => weeklyBudget.isRemoved)
                .map((weeklyBudget) => weeklyBudget.toDomain()),
        });
    }
}
