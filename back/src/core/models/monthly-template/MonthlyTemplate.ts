import MonthlyBudgetTemplate from "./MonthlyBudgetTemplate.js";
import MonthlyOutflowTemplate from "./MonthlyOutflowTemplate.js";
import {
  MonthlyBudgetTemplateNotFoundError,
  MonthlyOutflowTemplateNotFoundError,
  MonthlyTemplateNameCanNotBeEmptyError,
} from "../../errors/MonthlyTemplateErrors.js";

export default class MonthlyTemplate {
  id: string;
  name: string;
  isDefault: boolean;
  budgets: MonthlyBudgetTemplate[] = [];
  outflows: MonthlyOutflowTemplate[] = [];
  /** Mois de référence, null tant qu'un use-case ne l'a pas fourni via `assignMonth`. */
  month: Date | null = null;
  startingBalance: number;

  constructor(props: {
    id: string;
    budgets?: MonthlyBudgetTemplate[];
    outflows?: MonthlyOutflowTemplate[];
    isDefault: boolean;
    name: string;
  }) {
    this.id = props.id;
    this.startingBalance = 0;
    this.isDefault = props.isDefault;
    this.name = props.name;

    if (props.budgets) {
      this.budgets = props.budgets;
    }
    if (props.outflows) {
      this.outflows = props.outflows;
    }
  }

  /** Mois de référence proposé pour créer un mois depuis ce template, fourni par le use-case. */
  assignMonth(month: Date): this {
    this.month = month;
    return this;
  }

  updateName(name: string) {
    if (name.length === 0) {
      throw new MonthlyTemplateNameCanNotBeEmptyError();
    }
    this.name = name;
  }

  updateIsDefault(isDefault: boolean) {
    this.isDefault = isDefault;
  }

  removeOutflow(outflowId: string) {
    if (!this.outflows.some((o) => o.id === outflowId)) {
      throw new MonthlyOutflowTemplateNotFoundError();
    }
    this.outflows = this.outflows.filter((o) => o.id !== outflowId);
  }

  removeBudget(budgetId: string) {
    if (!this.budgets.some((b) => b.id === budgetId)) {
      throw new MonthlyBudgetTemplateNotFoundError();
    }
    this.budgets = this.budgets.filter((b) => b.id !== budgetId);
  }

  updateOutflow(outflowId: string, label: string, amount: number) {
    const index = this.outflows.findIndex((o) => o.id === outflowId);
    if (index === -1) {
      throw new MonthlyOutflowTemplateNotFoundError();
    }
    const updated = new MonthlyOutflowTemplate({ id: outflowId, label, amount });
    this.outflows[index] = updated;
    return updated;
  }

  updateBudget(budgetId: string, name: string, initialBalance: number) {
    const index = this.budgets.findIndex((b) => b.id === budgetId);
    if (index === -1) {
      throw new MonthlyBudgetTemplateNotFoundError();
    }
    const updated = new MonthlyBudgetTemplate({
      id: budgetId,
      name,
      initialBalance,
    });
    this.budgets[index] = updated;
    return updated;
  }

  addOutflow(outflow: MonthlyOutflowTemplate) {
    this.outflows.push(outflow);
  }

  addBudget(budget: MonthlyBudgetTemplate) {
    this.budgets.push(budget);
  }

  duplicate(props: { name: string; newId: () => string }): MonthlyTemplate {
    return new MonthlyTemplate({
      id: props.newId(),
      name: props.name,
      isDefault: false,
      outflows: this.outflows.map(
        (outflow) =>
          new MonthlyOutflowTemplate({
            id: props.newId(),
            label: outflow.label,
            amount: outflow.amount,
          })
      ),
      budgets: this.budgets.map(
        (budget) =>
          new MonthlyBudgetTemplate({
            id: props.newId(),
            name: budget.name,
            initialBalance: budget.initialBalance,
          })
      ),
    });
  }
}
