import type { MonthService } from './month-service.js';
import type { MonthView } from './month-view.js';

export type UpdateExpenseUseCase = (input: {
  monthId: string;
  weeklyBudgetId: string;
  expenseId: string;
  /** Libellé API (ex. « 🔥 Kebab »). */
  label: string;
  amount: number;
  /** Nouveau jour de la dépense (YYYY-MM-DD) ; inchangé si absent. */
  date?: string;
}) => Promise<MonthView>;

export function createUpdateExpense({ monthService }: { monthService: MonthService }): UpdateExpenseUseCase {
  return ({ monthId, weeklyBudgetId, expenseId, label, amount, date }) =>
    monthService.updateExpense({ monthId, weeklyBudgetId, expenseId, label, amount, ...(date ? { date } : {}) });
}
