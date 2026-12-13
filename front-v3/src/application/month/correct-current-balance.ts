import type { MonthService } from './month-service.js';
import type { MonthView } from './month-view.js';

export type CorrectCurrentBalanceUseCase = (input: {
  monthId: string;
  currentBalance: number;
}) => Promise<MonthView>;

export function createCorrectCurrentBalance({
  monthService,
}: {
  monthService: MonthService;
}): CorrectCurrentBalanceUseCase {
  return ({ monthId, currentBalance }) =>
    monthService.correctCurrentBalance({ monthId, currentBalance });
}
