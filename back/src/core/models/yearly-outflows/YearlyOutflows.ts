import {
  YearlySavingAmountMustBePositiveError,
  YearlySavingLabelCanNotBeEmptyError,
  YearlySavingsAddError,
  YearlySavingsIdDoesNotExistError,
  YearlySavingTypeDoesNotExistError,
} from "../../errors/YearlyOutflowsErrors.js";
import YearlyBudget from "./YearlyBudget.js";
import YearlyOutflow from "./YearlyOutflow.js";

export default class YearlyOutflows {
  private outflowsList: YearlyOutflow[] = [];
  private budgetsList: YearlyBudget[] = [];

  constructor(
    outflowsList: YearlyOutflow[] = [],
    budgetsList: YearlyBudget[] = []
  ) {
    this.outflowsList = outflowsList ?? [];
    this.budgetsList = budgetsList ?? [];
  }

  getAll() {
    return [...this.outflowsList, ...this.budgetsList];
  }

  add(saving: YearlyOutflow | YearlyBudget) {
    if (saving.month < 1 || saving.month > 12) {
      throw new YearlySavingsAddError();
    }
    if (saving.type === "outflow") {
      assertValidSaving(saving.label, saving.amount);
    } else {
      assertValidSaving(saving.name, saving.initialBalance);
    }
    switch (saving.type) {
      case "outflow":
        this.outflowsList.push(saving);
        break;
      case "budget":
        this.budgetsList.push(saving);
        break;
      default:
        throw new YearlySavingTypeDoesNotExistError();
    }
  }

  update(id: string, label: string, amount: number) {
    assertValidSaving(label, amount);
    const outflowIndex = this.outflowsList.findIndex((o) => o.id === id);
    if (outflowIndex !== -1) {
      const current = this.outflowsList[outflowIndex];
      const updated = new YearlyOutflow({
        id,
        month: current.month,
        label,
        amount,
      });
      this.outflowsList[outflowIndex] = updated;
      return updated;
    }
    const budgetIndex = this.budgetsList.findIndex((b) => b.id === id);
    if (budgetIndex !== -1) {
      const current = this.budgetsList[budgetIndex];
      const updated = new YearlyBudget({
        id,
        month: current.month,
        name: label,
        initialBalance: amount,
      });
      this.budgetsList[budgetIndex] = updated;
      return updated;
    }
    throw new YearlySavingsIdDoesNotExistError();
  }

  remove(id: string) {
    const outflow = this.outflowsList.find((o) => o.id === id);
    const budget = this.budgetsList.find((o) => o.id === id);
    if (outflow) {
      this.outflowsList = this.outflowsList.filter((o) => o.id !== id);
    }
    if (budget) {
      this.budgetsList = this.budgetsList.filter((o) => o.id !== id);
    }
    if (!outflow && !budget) {
      throw new YearlySavingsIdDoesNotExistError();
    }
  }
}

function assertValidSaving(label: string, amount: number) {
  if (label.trim().length === 0) {
    throw new YearlySavingLabelCanNotBeEmptyError();
  }
  if (amount <= 0) {
    throw new YearlySavingAmountMustBePositiveError();
  }
}
