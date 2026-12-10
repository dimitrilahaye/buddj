import {
  MonthlyBudgetTemplateNameCanNotBeEmptyError,
  MonthlyBudgetTemplateInitialBalanceMustBePositiveError,
} from "../../errors/MonthlyTemplateErrors.js";

export default class MonthlyBudgetTemplate {
  id: string;
  name: string;
  initialBalance: number;

  constructor(props: { id: string; name: string; initialBalance: number }) {
    this.id = props.id;
    if (props.name.length === 0) {
      throw new MonthlyBudgetTemplateNameCanNotBeEmptyError();
    }
    this.name = props.name;
    if (props.initialBalance <= 0) {
      throw new MonthlyBudgetTemplateInitialBalanceMustBePositiveError();
    }
    this.initialBalance = Number(props.initialBalance.toFixed(2));
  }
}
