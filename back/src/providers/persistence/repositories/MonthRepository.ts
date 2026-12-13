import MonthRepository from "../../../core/ports/repositories/MonthRepository.js";
import Month from "../../../core/models/month/Month.js";
import { MonthDao } from "../entities/Month.js";
import WeeklyExpense from "../../../core/models/month/account/WeeklyExpense.js";
import { WeeklyExpenseDao } from "../entities/WeeklyExpense.js";
import { WeeklyBudgetDao } from "../entities/WeeklyBudget.js";
import { OutflowDao } from "../entities/Outflow.js";
import AccountOutflow from "../../../core/models/month/account/AccountOutflow.js";
import { AccountDao } from "../entities/Account.js";
import TransferableMonth from "../../../core/models/transferable-month/TransferableMonth.js";
import WeeklyBudget from "../../../core/models/month/account/WeeklyBudget.js";

export default class TypeOrmMonthRepository implements MonthRepository {
  async addExpenseToWeeklyBudget(
    month: Month,
    weeklyId: string,
    expense: WeeklyExpense
  ): Promise<void> {
    const weekly = month.account.weeklyBudgets.find(
      (weekly) => weekly.id === weeklyId
    );
    const weeklyDao = await WeeklyBudgetDao.findOne({
      where: { id: weeklyId },
    });
    if (weekly && weeklyDao) {
      const expenseDao = WeeklyExpenseDao.fromDomain(expense);
      expenseDao.weeklyBudget = weeklyDao;
      await WeeklyExpenseDao.getRepository().manager.transaction(
        async (manager) => {
          await manager.save(expenseDao);
          await manager.update(WeeklyBudgetDao, weeklyDao.id, {
            currentBalance: weekly.currentBalance,
          });
        }
      );
    }
  }

  async addOutflow(month: Month, outflow: AccountOutflow): Promise<void> {
    const accountDao = await AccountDao.findOne({
      where: { id: month.account.id },
    });
    const outflowDao = OutflowDao.fromDomain(outflow);
    if (accountDao) {
      outflowDao.account = accountDao;
      await outflowDao.save();
    }
  }

  async addBudget(month: Month, budget: WeeklyBudget): Promise<void> {
    const accountDao = await AccountDao.findOne({
      where: { id: month.account.id },
    });
    const budgetDao = WeeklyBudgetDao.fromDomain(budget);
    if (accountDao) {
      budgetDao.account = accountDao;
      await budgetDao.save();
    }
  }

  async updateBudget(budgetId: string, name: string): Promise<void> {
    await WeeklyBudgetDao.update(budgetId, {
      name,
    });
  }

  async updateOutflow(outflow: AccountOutflow): Promise<void> {
    await OutflowDao.update(outflow.id, {
      label: outflow.label,
      amount: outflow.amount,
    });
  }

  async updateAccountBalanceAdjustment(month: Month): Promise<void> {
    await AccountDao.update(month.account.id, {
      balanceAdjustment: month.account.balanceAdjustment,
    });
  }

  async manageOutflowsChecking(outflows: AccountOutflow[]): Promise<void> {
    for (const { id, isChecked, checkedAt } of outflows) {
      await OutflowDao.update(id, {
        isChecked,
        checkedAt,
      });
    }
  }

  async manageExpensesChecking(
    month: Month,
    weeklyBudgets: {
      id: string;
      expenses: { id: string; isChecked: boolean }[];
    }[]
  ): Promise<void> {
    for (const { id, expenses } of weeklyBudgets) {
      const weekly = month.account.weeklyBudgets.find(
        (weekly) => weekly.id === id
      );
      if (weekly) {
        await WeeklyBudgetDao.update(weekly.id, {
          currentBalance: weekly.currentBalance,
        });
        for (const { id: expenseId, isChecked } of expenses) {
          await WeeklyExpenseDao.update(expenseId, {
            isChecked,
            checkedAt: weekly.findExpenseById(expenseId).checkedAt,
          });
        }
      }
    }
  }

  async archive(month: Month): Promise<void> {
    await MonthDao.getRepository().update(month.id, {
      isArchived: month.isArchived,
    });
  }

  async unarchive(month: Month): Promise<void> {
    await MonthDao.getRepository().update(month.id, {
      isArchived: month.isArchived,
    });
  }

  async save(month: Month): Promise<Month> {
    const dao = MonthDao.fromDomain(month);
    const savedMonth = await dao.save();

    return savedMonth.toDomain();
  }

  async findAllUnarchived(): Promise<Month[]> {
    const unarchivedMonths = await MonthDao.find({
      where: {
        isArchived: false,
      },
    });

    return unarchivedMonths.map((month) => {
      return month.toDomain();
    });
  }

  async getById(monthId: string): Promise<Month | null> {
    const dao = await MonthDao.findOne({ where: { id: monthId } });
    if (dao === null) {
      return null;
    }

    return dao.toDomain();
  }

  async deleteExpense(
    month: Month,
    weeklyId: string,
    expenseId: string
  ): Promise<void> {
    const weekly = month.account.weeklyBudgets.find(
      (weekly) => weekly.id === weeklyId
    );
    await WeeklyExpenseDao.getRepository().manager.transaction(
      async (manager) => {
        await manager.delete(WeeklyExpenseDao, expenseId);
        if (weekly) {
          await manager.update(WeeklyBudgetDao, weeklyId, {
            currentBalance: weekly.currentBalance,
          });
        }
      }
    );
  }

  async deleteOutflow(outflowId: string): Promise<void> {
    await OutflowDao.getRepository().delete(outflowId);
  }

  async updateWeeklyBudgetCurrentBalance(
    month: Month,
    weeklyId: string
  ): Promise<void> {
    const weekly = month.account.weeklyBudgets.find(
      (weekly) => weekly.id === weeklyId
    );
    if (weekly) {
      await WeeklyBudgetDao.update(weeklyId, {
        currentBalance: weekly.currentBalance,
      });
    }
  }

  // Les mois récents sont datés du 1er à minuit UTC, les plus anciens du 1er à minuit
  // heure de Paris (la veille en UTC) : comparer en heure de Paris couvre les deux.
  async existsForCalendarMonth(date: Date): Promise<boolean> {
    return MonthDao.createQueryBuilder("month")
      .where(
        "date_trunc('month', month.date AT TIME ZONE 'Europe/Paris') = date_trunc('month', CAST(:date AS timestamptz) AT TIME ZONE 'Europe/Paris')",
        { date: date.toISOString() }
      )
      .getExists();
  }

  async findAllArchived(): Promise<Month[]> {
    const archivedMonths = await MonthDao.find({
      where: {
        isArchived: true,
      },
    });

    return archivedMonths.map((month) => {
      return month.toDomain();
    });
  }

  async delete(month: Month): Promise<void> {
    await MonthDao.getRepository().manager.transaction(async (manager) => {
      await manager.delete(MonthDao, month.id);
      await manager.delete(AccountDao, month.account.id);
    });
  }

  async getTransferableById(
    monthId: string
  ): Promise<TransferableMonth | null> {
    const dao = await MonthDao.findOne({ where: { id: monthId } });
    if (dao === null) {
      return null;
    }

    return new TransferableMonth(dao.toDomain());
  }

  async updateWeeklyBudgetInitialBalance(
    month: Month,
    weeklyId: string
  ): Promise<void> {
    const weekly = month.account.weeklyBudgets.find(
      (weekly) => weekly.id === weeklyId
    );
    if (weekly) {
      await WeeklyBudgetDao.update(weeklyId, {
        initialBalance: weekly.initialBalance,
      });
    }
  }

  /** Masque le budget au lieu de l'effacer : ses dépenses cochées restent sorties du compte */
  async removeBudget(budgetId: string): Promise<void> {
    await WeeklyBudgetDao.update(budgetId, { isRemoved: true });
  }
}
