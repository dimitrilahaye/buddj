/** Dépense rattachée à un budget (enveloppe). */
export interface BudgetExpense {
  /** Id API (requis pour PUT expenses/checking). */
  id?: string;
  icon: string;
  desc: string;
  amount: number;
  taken?: boolean;
  /** Date de coche (ISO), absente pour les dépenses cochées avant son suivi. */
  checkedAt?: string;
  /** Jour de la dépense (YYYY-MM-DD, calendrier local). */
  day?: string;
}

export interface Budget {
  name: string;
  icon: string;
  allocated: number;
  /** Id hebdomadaire API (`account.weeklyBudgets[].id`). */
  weeklyBudgetId?: string;
  /** Budget issu des sorties annuelles. */
  yearly?: boolean;
  expenses: BudgetExpense[];
}

export interface BudgetGroupData {
  title: string;
  previous?: boolean;
  /** Budgets issus des sorties annuelles. */
  annual?: boolean;
  showAdd?: boolean;
  budgets: Budget[];
}

/** Charge récurrente (écran charges). */
export interface ChargeItemData {
  id?: string;
  icon: string;
  label: string;
  amount: number;
  taken?: boolean;
  /** Date de coche (ISO), absente pour les charges cochées avant son suivi. */
  checkedAt?: string;
  previous?: boolean;
  /** Charge issue des sorties annuelles. */
  yearly?: boolean;
}

export interface OutflowData {
  id: string;
  pendingFrom: string | null;
  label: string;
  amount: number;
  isChecked: boolean;
  checkedAt?: string | null;
}

export interface ChargeGroupData {
  title?: string;
  previous?: boolean;
  /** Charges issues des sorties annuelles. */
  annual?: boolean;
  showAdd?: boolean;
  addLabel?: string;
  addTitle?: string;
  charges: ChargeItemData[];
}
