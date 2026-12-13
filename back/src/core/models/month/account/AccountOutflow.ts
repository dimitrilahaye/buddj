import {
  AccountOutflowAmountMustBePositiveError,
  AccountOutflowLabelCanNotBeEmptyError,
} from "../../../errors/AccountOuflowErrors.js";

export default class AccountOutflow {
  id: string;
  amount: number;
  label: string;
  isChecked: boolean;
  checkedAt: Date | null;
  pendingFrom: Date | null = null;
  isYearly: boolean;

  constructor(props: {
    id: string;
    label: string;
    amount: number;
    isChecked?: boolean;
    checkedAt?: Date | null;
    pendingFrom?: Date;
    isYearly?: boolean;
  }) {
    this.id = props.id;
    this.label = props.label;
    this.amount = props.amount;
    this.isChecked = props.isChecked ?? false;
    this.checkedAt = props.checkedAt ?? null;
    this.isYearly = props.isYearly ?? false;
    if (props.pendingFrom) {
      this.pendingFrom = props.pendingFrom;
    }
  }

  /** Date la coche à sa première transition : recocher une sortie déjà cochée garde la date d'origine */
  check(checkedAt: Date) {
    if (!this.isChecked) {
      this.checkedAt = checkedAt;
    }
    this.isChecked = true;
  }

  uncheck() {
    this.isChecked = false;
    this.checkedAt = null;
  }

  static assertValid(label: string, amount: number) {
    if (label.trim().length === 0) {
      throw new AccountOutflowLabelCanNotBeEmptyError();
    }
    if (amount <= 0) {
      throw new AccountOutflowAmountMustBePositiveError();
    }
  }

  update(label: string, amount: number) {
    AccountOutflow.assertValid(label, amount);
    this.label = label;
    this.amount = Number(amount.toFixed(2));
  }
}
