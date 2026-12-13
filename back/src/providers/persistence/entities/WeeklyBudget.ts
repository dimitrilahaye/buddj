import {
  BaseEntity,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from "typeorm";
import { AccountDao } from "./Account.js";
import WeeklyBudget from "../../../core/models/month/account/WeeklyBudget.js";
import { WeeklyExpenseDao } from "./WeeklyExpense.js";

@Entity({ name: "weekly_budgets" })
export class WeeklyBudgetDao extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar" })
  name: string;

  @Column({ type: "decimal", name: "initial_balance" })
  initialBalance: number;

  @Column({ type: "decimal", name: "current_balance" })
  currentBalance: number;

  @Column({
    type: "timestamptz",
    name: "start_at",
    default: null,
    nullable: true,
  })
  startAt: Date | null;

  @Column({
    type: "timestamptz",
    name: "end_at",
    default: null,
    nullable: true,
  })
  endAt: Date | null;

  @Column({
    type: "timestamptz",
    name: "pending_from",
    default: null,
    nullable: true,
  })
  pendingFrom: Date | null;

  @Column({ type: "boolean", name: "is_yearly", default: false })
  isYearly: boolean;

  /** Budget masqué : ses dépenses cochées restent dans le solde actuel du compte */
  @Column({ type: "boolean", name: "is_removed", default: false })
  isRemoved: boolean;

  @ManyToOne(() => AccountDao, (account) => account.weeklyBudgets, {
    onDelete: "CASCADE",
    orphanedRowAction: "delete",
  })
  @JoinColumn({ name: "account_id" })
  account: AccountDao;

  @OneToMany(() => WeeklyExpenseDao, (expense) => expense.weeklyBudget, {
    eager: true,
    cascade: true,
  })
  expenses: WeeklyExpenseDao[];

  static fromDomain(model: WeeklyBudget, isRemoved = false) {
    return WeeklyBudgetDao.create({
      id: model.id,
      name: model.name,
      currentBalance: Number(model.currentBalance),
      initialBalance: Number(model.initialBalance),
      startAt: model.startAt,
      endAt: model.endAt,
      expenses: model.expenses.map((expense) =>
        WeeklyExpenseDao.fromDomain(expense)
      ),
      pendingFrom: model.pendingFrom ? new Date(model.pendingFrom) : null,
      isYearly: model.isYearly,
      isRemoved,
    });
  }

  toDomain(): WeeklyBudget {
    return new WeeklyBudget({
      id: this.id,
      name: this.name,
      initialBalance: Number(this.initialBalance),
      expenses: this.expenses.map((expense) => expense.toDomain()),
      pendingFrom: this.pendingFrom ? new Date(this.pendingFrom) : null,
      isYearly: this.isYearly,
    });
  }
}
