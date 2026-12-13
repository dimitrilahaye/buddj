import { describe, it, expect } from 'vitest';
import { createMonthServiceFromInMemory } from '../../src/adapters/month-service-from-in-memory.js';
import type { MonthView } from '../../src/application/month/month-view.js';

/**
 * Le faux service suit les mêmes règles que le serveur pour le solde actuel :
 * seules les lignes cochées sortent du compte, un budget supprimé est masqué
 * et ses dépenses cochées restent sorties.
 */
const MONTH_ID = '52bd55a5-9fb6-4f49-a56e-9a965985cf2e';
const WEEK = '3157ec1f-2ecc-4789-af7c-3926b71f7933';

function month(): MonthView {
  return {
    id: MONTH_ID,
    isoDate: '2026-03-01T00:00:00.000Z',
    displayLabel: 'Mars 2026',
    currentBalance: 4000,
    projectedBalance: 1000,
    budgetGroups: [
      {
        title: 'Budgets de Mars 2026',
        showAdd: true,
        budgets: [
          {
            name: 'Semaine 1',
            icon: '💰',
            allocated: 200,
            weeklyBudgetId: WEEK,
            expenses: [
              { id: 'courses', icon: '💰', desc: 'Courses', amount: 50, taken: false },
              { id: 'resto', icon: '💰', desc: 'Resto', amount: 30, taken: true },
            ],
          },
        ],
      },
    ],
    chargeGroups: [
      {
        title: 'Charges de Mars 2026',
        charges: [
          { id: 'loyer', icon: '🏠', label: 'Loyer', amount: 800, taken: true },
          { id: 'edf', icon: '💡', label: 'EDF', amount: 60, taken: false },
        ],
      },
    ],
    outflows: [
      { id: 'loyer', pendingFrom: null, label: '🏠 Loyer', amount: 800, isChecked: true },
      { id: 'edf', pendingFrom: null, label: '💡 EDF', amount: 60, isChecked: false },
    ],
  };
}

function service() {
  return createMonthServiceFromInMemory({ months: [month()] });
}

describe('solde actuel du faux service en mémoire', () => {
  it('balance-front-03 déduit une dépense cochée et la rend quand elle est décochée', async () => {
    const s = service();

    const checked = await s.putExpensesChecking(MONTH_ID, {
      weeklyBudgets: [{ id: WEEK, expenses: [{ id: 'courses', isChecked: true }, { id: 'resto', isChecked: true }] }],
    });
    expect(checked.currentBalance).toBe(3950);

    const unchecked = await s.putExpensesChecking(MONTH_ID, {
      weeklyBudgets: [{ id: WEEK, expenses: [{ id: 'courses', isChecked: false }, { id: 'resto', isChecked: true }] }],
    });
    expect(unchecked.currentBalance).toBe(4000);
  });

  it('balance-front-04 rend le montant d’une dépense cochée supprimée', async () => {
    const updated = await service().deleteExpense({ monthId: MONTH_ID, weeklyBudgetId: WEEK, expenseId: 'resto' });

    expect(updated.currentBalance).toBe(4030);
  });

  it('balance-front-05 rend le montant d’une charge cochée supprimée', async () => {
    const updated = await service().deleteOutflow({ monthId: MONTH_ID, outflowId: 'loyer' });

    expect(updated.currentBalance).toBe(4800);
  });

  it('balance-front-06 suit le nouveau montant d’une dépense cochée', async () => {
    const updated = await service().updateExpense({
      monthId: MONTH_ID,
      weeklyBudgetId: WEEK,
      expenseId: 'resto',
      label: 'Resto',
      amount: 45,
    });

    expect(updated.currentBalance).toBe(3985);
  });

  it('balance-front-07 suit le nouveau montant d’une charge cochée', async () => {
    const updated = await service().updateOutflow({ monthId: MONTH_ID, outflowId: 'loyer', label: 'Loyer', amount: 850 });

    expect(updated.currentBalance).toBe(3950);
  });

  it('balance-front-08 ne bouge pas quand on modifie une ligne non cochée', async () => {
    const s = service();

    await s.updateOutflow({ monthId: MONTH_ID, outflowId: 'edf', label: 'EDF', amount: 70 });
    const updated = await s.updateExpense({
      monthId: MONTH_ID,
      weeklyBudgetId: WEEK,
      expenseId: 'courses',
      label: 'Courses',
      amount: 55,
    });

    expect(updated.currentBalance).toBe(4000);
  });

  it('balance-front-09 ne bouge pas quand on ajoute une charge, un budget ou une dépense', async () => {
    const s = service();

    await s.createOutflow({ monthId: MONTH_ID, label: 'Box', amount: 30 });
    await s.createBudget({ monthId: MONTH_ID, name: 'Semaine 2', initialBalance: 150 });
    const updated = await s.createExpense({ monthId: MONTH_ID, weeklyBudgetId: WEEK, label: 'Pain', amount: 2 });

    expect(updated.currentBalance).toBe(4000);
  });

  it('balance-front-10 garde les dépenses cochées d’un budget supprimé hors du compte', async () => {
    const s = service();
    await s.deleteExpense({ monthId: MONTH_ID, weeklyBudgetId: WEEK, expenseId: 'courses' });

    const updated = await s.deleteBudget({ monthId: MONTH_ID, budgetId: WEEK });

    expect(updated.currentBalance).toBe(4000);
  });

  it('balance-front-11 continue de suivre les coches après une correction', async () => {
    const s = service();
    await s.correctCurrentBalance({ monthId: MONTH_ID, currentBalance: 3500 });

    const updated = await s.putOutflowsChecking({
      monthId: MONTH_ID,
      body: {
        outflows: [
          { id: 'loyer', pendingFrom: null, label: '🏠 Loyer', amount: 800, isChecked: true },
          { id: 'edf', pendingFrom: null, label: '💡 EDF', amount: 60, isChecked: true },
        ],
      },
    });

    expect(updated.currentBalance).toBe(3440);
  });
});
