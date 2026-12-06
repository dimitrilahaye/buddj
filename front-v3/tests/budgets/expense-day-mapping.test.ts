import { describe, it, expect } from 'vitest';
import { mapApiMonthPayloadToView, type ApiMonthPayload } from '../../src/adapters/map-api-month-to-view.js';

const WEEK_A = '3157ec1f-2ecc-4789-af7c-3926b71f7933';

function payloadWithExpense(expense: ApiMonthPayload['account']['weeklyBudgets'][number]['expenses'][number]): ApiMonthPayload {
  return {
    id: '52bd55a5-9fb6-4f49-a56e-9a965985cf2e',
    date: '2026-12-01T00:00:00.000Z',
    dashboard: {
      account: { currentBalance: 4000, forecastBalance: 150.3 },
      weeks: { weeklyBudgets: [] },
    },
    account: {
      id: 'a66640a1-ab8e-472e-bdf9-5ba8207a8f2b',
      currentBalance: 4000,
      weeklyBudgets: [{ id: WEEK_A, name: '💰 Semaine 1', pendingFrom: null, expenses: [expense] }],
    },
  };
}

describe('jour des dépenses reçu de l’API', () => {
  it('donne le jour calendaire de la date de la dépense', () => {
    const month = mapApiMonthPayloadToView(
      payloadWithExpense({ id: 'e-1', amount: 12, label: '🛒 Courses', isChecked: false, date: '2026-12-03T09:30:00.000Z' }),
    );

    expect(month.budgetGroups[0]!.budgets[0]!.expenses[0]!.day).toBe('2026-12-03');
  });

  it('n’invente pas de jour quand l’API n’en fournit pas', () => {
    const month = mapApiMonthPayloadToView(
      payloadWithExpense({ id: 'e-1', amount: 12, label: '🛒 Courses', isChecked: false }),
    );

    expect(month.budgetGroups[0]!.budgets[0]!.expenses[0]!.day).toBeUndefined();
  });
});
