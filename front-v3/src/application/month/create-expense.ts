import type { MonthService } from './month-service.js';
import type { MonthView } from './month-view.js';

export type CreateExpenseUseCase = (input: {
  monthId: string;
  weeklyBudgetId: string;
  label: string;
  amount: number;
  /** Jour de la dépense (YYYY-MM-DD) ; aujourd’hui si absent. */
  date?: string;
}) => Promise<MonthView>;

export function createCreateExpense({ monthService }: { monthService: MonthService }): CreateExpenseUseCase {
  return ({ monthId, weeklyBudgetId, label, amount, date }) =>
    monthService.createExpense({ monthId, weeklyBudgetId, label, amount, ...(date ? { date } : {}) });
}
