import {
  AccountBudgetBalanceCanNotBeNegativeError,
  AccountBudgetInitialBalanceMustBePositiveError,
  AccountBudgetNameCantBeEmptyError,
} from "../../../errors/WeeklyBudgetErrors.js";
import WeeklyExpense from "./WeeklyExpense.js";
import { WeeklyExpenseNotFoundError } from "../../../errors/WeeklyExpenseErrors.js";

export default class WeeklyBudget {
  id: string;
  name: string;
  initialBalance: number;
  currentBalance: number;
  startAt: Date | null;
  endAt: Date | null;
  expenses: WeeklyExpense[];
  pendingFrom: Date | null = null;
  isYearly: boolean;

  constructor(props: {
    id: string;
    name: string;
    initialBalance: number;
    expenses?: WeeklyExpense[];
    pendingFrom?: Date;
    isYearly?: boolean;
  }) {
    this.initialBalance = Number(props.initialBalance.toFixed(2));
    this.id = props.id;
    if (props.name.length === 0) {
      throw new AccountBudgetNameCantBeEmptyError();
    }
    this.name = props.name;
    this.startAt = null;
    this.endAt = null;
    this.expenses = props.expenses ?? [];
    this.isYearly = props.isYearly ?? false;
    if (props.pendingFrom) {
      this.pendingFrom = props.pendingFrom;
    }
    this.calculateCurrentBalance();
  }

  static assertValid(name: string, initialBalance: number) {
    if (name.trim().length === 0) {
      throw new AccountBudgetNameCantBeEmptyError();
    }
    if (initialBalance <= 0) {
      throw new AccountBudgetInitialBalanceMustBePositiveError();
    }
  }

  private assertCanSpend(amount: number) {
    if (Number((this.currentBalance - amount).toFixed(2)) < 0) {
      throw new AccountBudgetBalanceCanNotBeNegativeError();
    }
  }

  assertBalanceIsNotNegative() {
    if (this.currentBalance < 0) {
      throw new AccountBudgetBalanceCanNotBeNegativeError();
    }
  }

  isPending() {
    return this.pendingFrom !== null;
  }

  addExpense(expense: WeeklyExpense) {
    this.assertCanSpend(expense.amount);
    this.expenses.push(expense);
    this.calculateCurrentBalance();
  }

  checkExpense(expenseId: string) {
    const expense = this.findExpenseById(expenseId);
    expense.check();
    this.calculateCurrentBalance();
  }

  uncheckExpense(expenseId: string) {
    const expense = this.findExpenseById(expenseId);
    expense.uncheck();
    this.calculateCurrentBalance();
  }

  deleteExpenseById(expenseId: string) {
    this.expenses = this.expenses.filter((expense) => expense.id !== expenseId);
    this.calculateCurrentBalance();
  }

  updateExpenseAmount(expenseId: string, amount: number) {
    const expense = this.findExpenseById(expenseId);
    if (amount > expense.amount) {
      this.assertCanSpend(amount - expense.amount);
    }
    expense.updateAmount(amount);
    this.calculateCurrentBalance();
  }

  updateExpenseLabel(expenseId: string, label: string) {
    const expense = this.findExpenseById(expenseId);
    expense.updateLabel(label);
  }

  moveExpenseToDay(expenseId: string, day: string) {
    const expense = this.findExpenseById(expenseId);
    expense.moveToDay(day);
  }

  updateName(name: string) {
    if (name.length === 0) {
      throw new AccountBudgetNameCantBeEmptyError();
    }
    this.name = name;
  }

  canBeRemoved() {
    return this.expenses.filter((expense) => !expense.isChecked).length === 0;
  }

  findExpenseById(expenseId: string) {
    const expense = this.expenses.find((expense) => expense.id === expenseId);
    if (!expense) {
      throw new WeeklyExpenseNotFoundError();
    }
    return expense;
  }

  get amountForOutflow() {
    const sumOfCheckedExpensesAmount = this.expenses
      .filter((expense) => expense.isChecked)
      .reduce((prev, curr) => prev + curr.amount, 0);

    let amountForOutflow = Number(
      (this.initialBalance - sumOfCheckedExpensesAmount).toFixed(2)
    );

    if (this.currentBalance <= 0) {
      amountForOutflow -= this.currentBalance;
    }

    return Number(amountForOutflow.toFixed(2));
  }

  calculateCurrentBalance() {
    const sumOfAllExpenses = this.expenses.reduce(
      (prev, curr) => prev + curr.amount,
      0
    );
    this.currentBalance = Number(
      (this.initialBalance - sumOfAllExpenses).toFixed(2)
    );
  }
}
