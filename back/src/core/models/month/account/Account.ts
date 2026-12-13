import AccountOutflow from "./AccountOutflow.js";
import WeeklyBudget from "./WeeklyBudget.js";
import WeeklyExpense from "./WeeklyExpense.js";
import {
  AccountBudgetCanNotBeRemovedError,
  WeeklyBudgetNotFoundError,
} from "../../../errors/WeeklyBudgetErrors.js";
import { AccountOutflowNotFoundError } from "../../../errors/AccountOuflowErrors.js";

export default class Account {
  id: string;
  startingBalance: number;
  /** Écart saisi à la main pour recaler le solde actuel sur celui de la banque */
  balanceAdjustment: number;
  outflows: AccountOutflow[] = [];
  weeklyBudgets: WeeklyBudget[] = [];
  /** Budgets masqués : leurs dépenses cochées restent sorties du compte */
  removedWeeklyBudgets: WeeklyBudget[] = [];

  constructor(props: {
    id: string;
    startingBalance: number;
    balanceAdjustment?: number;
    outflows?: AccountOutflow[];
    weeklyBudgets?: WeeklyBudget[];
    removedWeeklyBudgets?: WeeklyBudget[];
  }) {
    this.id = props.id;
    this.startingBalance = Number(props.startingBalance.toFixed(2));
    this.balanceAdjustment = Number((props.balanceAdjustment ?? 0).toFixed(2));
    this.outflows = props.outflows;
    this.weeklyBudgets = props.weeklyBudgets;
    this.removedWeeklyBudgets = props.removedWeeklyBudgets ?? [];
  }

  /** Solde de départ + ajustement − charges cochées − dépenses cochées, budgets masqués compris */
  get currentBalance(): number {
    const checkedOutflows = (this.outflows ?? [])
      .filter((outflow) => outflow.isChecked)
      .reduce((sum, outflow) => sum + outflow.amount, 0);
    const checkedExpenses = [
      ...(this.weeklyBudgets ?? []),
      ...this.removedWeeklyBudgets,
    ]
      .flatMap((budget) => budget.expenses)
      .filter((expense) => expense.isChecked)
      .reduce((sum, expense) => sum + expense.amount, 0);

    return Number(
      (
        this.startingBalance +
        this.balanceAdjustment -
        checkedOutflows -
        checkedExpenses
      ).toFixed(2)
    );
  }

  /** Recale le solde actuel sur la valeur saisie ; les coches suivantes continuent de s'y appliquer */
  correctCurrentBalance(currentBalance: number) {
    this.balanceAdjustment = Number(
      (this.balanceAdjustment + currentBalance - this.currentBalance).toFixed(2)
    );
  }

  addExpenseToWeeklyBudget(weeklyId: string, expense: WeeklyExpense) {
    const weekly = this.findWeeklyBudgetById(weeklyId);
    weekly.addExpense(expense);
  }

  deleteExpenseFromWeeklyBudget(weeklyId: string, expenseId: string) {
    const weekly = this.findWeeklyBudgetById(weeklyId);
    weekly.deleteExpenseById(expenseId);
  }

  deleteOutflow(outflowId: string) {
    this.outflows = this.outflows.filter((outflow) => outflow.id !== outflowId);
  }

  addOutflow(outflow: AccountOutflow) {
    this.outflows.push(outflow);
  }

  addBudget(budget: WeeklyBudget) {
    this.weeklyBudgets.push(budget);
  }

  removeBudget(budgetId: string) {
    const budget = this.findWeeklyBudgetById(budgetId);
    if (!budget.canBeRemoved()) {
      throw new AccountBudgetCanNotBeRemovedError();
    }
    this.weeklyBudgets = this.weeklyBudgets.filter(
      (budget) => budget.id !== budgetId
    );
    this.removedWeeklyBudgets.push(budget);
  }

  updateExpenseAmountFromWeeklyBudget(
    weeklyId: string,
    expenseId: string,
    amount: number
  ) {
    const weekly = this.findWeeklyBudgetById(weeklyId);
    weekly.updateExpenseAmount(expenseId, amount);
  }

  updateExpenseLabelFromWeeklyBudget(
    weeklyId: string,
    expenseId: string,
    label: string
  ) {
    const weekly = this.findWeeklyBudgetById(weeklyId);
    weekly.updateExpenseLabel(expenseId, label);
  }

  moveExpenseToDayFromWeeklyBudget(
    weeklyId: string,
    expenseId: string,
    day: string
  ) {
    const weekly = this.findWeeklyBudgetById(weeklyId);
    weekly.moveExpenseToDay(expenseId, day);
  }

  findExpenseFromWeeklyBudget(weeklyId: string, expenseId: string) {
    return this.findWeeklyBudgetById(weeklyId).findExpenseById(expenseId);
  }

  checkExpense(weeklyId: string, expenseId: string, checkedAt: Date) {
    const weekly = this.findWeeklyBudgetById(weeklyId);
    weekly.checkExpense(expenseId, checkedAt);
  }

  uncheckExpense(weeklyId: string, expenseId: string) {
    const weekly = this.findWeeklyBudgetById(weeklyId);
    weekly.uncheckExpense(expenseId);
  }

  checkOutflow(outflowId: string, checkedAt: Date) {
    const outflow = this.findAccountOutflowById(outflowId);
    outflow.check(checkedAt);
  }

  uncheckOutflow(outflowId: string) {
    const outflow = this.findAccountOutflowById(outflowId);
    outflow.uncheck();
  }

  findOutflow(outflowId: string) {
    return this.findAccountOutflowById(outflowId);
  }

  updateOutflow(outflowId: string, label: string, amount: number) {
    const outflow = this.findAccountOutflowById(outflowId);
    outflow.update(label, amount);
    return outflow;
  }

  updateExpenseWeeklyBudget(
    originalWeeklyId: string,
    newWeeklyId: string,
    expenseId: string
  ) {
    if (originalWeeklyId === newWeeklyId) {
      return;
    }
    const originalWeekly = this.findWeeklyBudgetById(originalWeeklyId);
    const expense = originalWeekly.findExpenseById(expenseId);
    // Ajout d'abord : s'il est refusé, la dépense reste dans son budget d'origine.
    this.addExpenseToWeeklyBudget(newWeeklyId, expense);
    this.deleteExpenseFromWeeklyBudget(originalWeeklyId, expenseId);
  }

  updateBudget(budgetId: string, name: string) {
    const budget = this.findWeeklyBudgetById(budgetId);
    budget.updateName(name);
  }

  private findWeeklyBudgetById(weeklyId: string) {
    const weekly = this.weeklyBudgets.find((budget) => budget.id === weeklyId);
    if (weekly === undefined) {
      throw new WeeklyBudgetNotFoundError();
    }
    return weekly;
  }

  private findAccountOutflowById(outflowId: string) {
    const outflow = this.outflows.find((outflow) => outflow.id === outflowId);
    if (!outflow) {
      throw new AccountOutflowNotFoundError();
    }
    return outflow;
  }
}
