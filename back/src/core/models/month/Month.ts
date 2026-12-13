import Account from "./account/Account.js";
import Dashboard from "../dashboard/Dashboard.js";
import WeeklyExpense from "./account/WeeklyExpense.js";
import AccountOutflow from "./account/AccountOutflow.js";
import WeeklyBudget from "./account/WeeklyBudget.js";

export default class Month {
  id: string;
  date: Date;
  account: Account;
  startAt: Date | null;
  endAt: Date | null;
  isArchived: boolean;

  constructor(props: {
    id: string;
    date: Date;
    account: Account;
    isArchived?: boolean;
  }) {
    this.id = props.id;
    this.date = props.date;
    this.account = props.account;
    this.startAt = null;
    this.endAt = null;
    this.isArchived = props.isArchived ?? false;
  }

  archive() {
    this.isArchived = true;
  }

  unarchive() {
    this.isArchived = false;
  }

  dashboard() {
    return new Dashboard({ account: this.account });
  }

  updateExpenseWeeklyBudget(
    originalWeeklyId: string,
    newWeeklyId: string,
    expenseId: string
  ) {
    this.account.updateExpenseWeeklyBudget(
      originalWeeklyId,
      newWeeklyId,
      expenseId
    );
  }

  addExpenseToWeeklyBudget(weeklyId: string, expense: WeeklyExpense) {
    this.account.addExpenseToWeeklyBudget(weeklyId, expense);
  }

  deleteExpenseFromWeeklyBudget(weeklyId: string, expenseId: string) {
    this.account.deleteExpenseFromWeeklyBudget(weeklyId, expenseId);
  }

  updateExpenseAmountFromWeeklyBudget(
    weeklyId: string,
    expenseId: string,
    amount: number
  ) {
    this.account.updateExpenseAmountFromWeeklyBudget(
      weeklyId,
      expenseId,
      amount
    );
  }

  deleteOutflow(outflowId: string) {
    this.account.deleteOutflow(outflowId);
  }

  addOutflow(outflow: AccountOutflow) {
    this.account.addOutflow(outflow);
  }

  addBudget(outflow: WeeklyBudget) {
    this.account.addBudget(outflow);
  }

  updateBudget(budgetId: string, name: string) {
    this.account.updateBudget(budgetId, name);
  }

  updateExpenseLabelFromWeeklyBudget(
    weeklyId: string,
    expenseId: string,
    label: string
  ) {
    this.account.updateExpenseLabelFromWeeklyBudget(weeklyId, expenseId, label);
  }

  moveExpenseToDayFromWeeklyBudget(
    weeklyId: string,
    expenseId: string,
    day: string
  ) {
    this.account.moveExpenseToDayFromWeeklyBudget(weeklyId, expenseId, day);
  }

  findExpenseFromWeeklyBudget(weeklyId: string, expenseId: string) {
    return this.account.findExpenseFromWeeklyBudget(weeklyId, expenseId);
  }

  checkExpense(weeklyId: string, expenseId: string, checkedAt: Date) {
    this.account.checkExpense(weeklyId, expenseId, checkedAt);
  }

  uncheckExpense(weeklyId: string, expenseId: string) {
    this.account.uncheckExpense(weeklyId, expenseId);
  }

  checkOutflow(outflowId: string, checkedAt: Date) {
    this.account.checkOutflow(outflowId, checkedAt);
  }

  uncheckOutflow(outflowId: string) {
    this.account.uncheckOutflow(outflowId);
  }

  findOutflow(outflowId: string) {
    return this.account.findOutflow(outflowId);
  }

  updateOutflow(outflowId: string, label: string, amount: number) {
    return this.account.updateOutflow(outflowId, label, amount);
  }

  correctAccountCurrentBalance(currentBalance: number) {
    this.account.correctCurrentBalance(currentBalance);
  }

  removeBudget(budgetId: string) {
    this.account.removeBudget(budgetId);
  }
}
