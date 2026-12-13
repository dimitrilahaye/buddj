import { describe, it, expect, beforeEach } from 'vitest';
import { screen, waitFor, fireEvent, within } from '@testing-library/dom';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createMonthServiceFromInMemory } from '../../src/adapters/month-service-from-in-memory.js';
import { mapApiMonthPayloadToView } from '../../src/adapters/map-api-month-to-view.js';
import { LOADING_EXPENSES_CHECKING_TEXT } from '../../src/application/month/month-store.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-summary-bar balance-value="0" date="" projected-balance="0"></buddj-summary-bar>
    <main id="screen-outlet" role="main"></main>
  `;
}

function expenseDescs(): string[] {
  return Array.from(document.getElementsByTagName('buddj-expense-item')).map((el) => el.getAttribute('desc') ?? '');
}

describe('ordre des dépenses cochées', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('checked-order-05 affiche les cochées de la plus récente à la plus ancienne, les non datées en dernier par ordre alphabétique', async () => {
    shellDocument();
    const month = mapApiMonthPayloadToView({
      id: '52bd55a5-9fb6-4f49-a56e-9a965985cf2e',
      date: '2026-03-01T00:00:00.000Z',
      dashboard: {
        account: { currentBalance: 4000, forecastBalance: 150.3 },
        weeks: { weeklyBudgets: [{ weekId: 'w-1', weekName: 'Courses', initialBalance: 500, currentBalance: 300 }] },
      },
      account: {
        id: 'a66640a1-ab8e-472e-bdf9-5ba8207a8f2b',
        currentBalance: 4000,
        outflows: [],
        weeklyBudgets: [
          {
            id: 'w-1',
            name: 'Courses',
            pendingFrom: null,
            expenses: [
              { id: 'e-1', amount: 30, label: 'Marché', isChecked: false, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-2', amount: 20, label: 'Boulangerie', isChecked: true, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-3', amount: 15, label: 'Primeur', isChecked: true, checkedAt: '2026-03-10T08:00:00.000Z', date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-4', amount: 80, label: 'Supermarché', isChecked: true, checkedAt: '2026-03-12T08:00:00.000Z', date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-5', amount: 40, label: 'Fromager', isChecked: false, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-6', amount: 60, label: 'Caviste', isChecked: true, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
            ],
          },
        ],
      },
    });
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Mes budgets', level: 1 })).toBeTruthy();
    });

    expect(expenseDescs()).toEqual(['Fromager', 'Marché', 'Supermarché', 'Primeur', 'Boulangerie', 'Caviste']);
  });

  it('checked-order-06 place une dépense tout juste cochée en tête des cochées, avant et après la réponse du serveur', async () => {
    shellDocument();
    const month = mapApiMonthPayloadToView({
      id: '52bd55a5-9fb6-4f49-a56e-9a965985cf2e',
      date: '2026-03-01T00:00:00.000Z',
      dashboard: {
        account: { currentBalance: 4000, forecastBalance: 150.3 },
        weeks: { weeklyBudgets: [{ weekId: 'w-1', weekName: 'Courses', initialBalance: 500, currentBalance: 300 }] },
      },
      account: {
        id: 'a66640a1-ab8e-472e-bdf9-5ba8207a8f2b',
        currentBalance: 4000,
        outflows: [],
        weeklyBudgets: [
          {
            id: 'w-1',
            name: 'Courses',
            pendingFrom: null,
            expenses: [
              { id: 'e-1', amount: 30, label: 'Marché', isChecked: false, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-2', amount: 15, label: 'Primeur', isChecked: true, checkedAt: '2026-03-10T08:00:00.000Z', date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-3', amount: 80, label: 'Supermarché', isChecked: true, checkedAt: '2026-03-12T08:00:00.000Z', date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-4', amount: 40, label: 'Fromager', isChecked: false, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
            ],
          },
        ],
      },
    });
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Mes budgets', level: 1 })).toBeTruthy();
    });
    const marche = Array.from(document.getElementsByTagName('buddj-expense-item')).find((el) => el.getAttribute('desc') === 'Marché');

    fireEvent.click(within(marche as HTMLElement).getByRole('checkbox'));

    expect(expenseDescs()).toEqual(['Fromager', 'Marché', 'Supermarché', 'Primeur']);
    await waitFor(() => {
      expect(screen.getByRole('status', { name: LOADING_EXPENSES_CHECKING_TEXT })).toBeTruthy();
    });
    await waitFor(() => {
      expect(screen.queryByRole('status', { name: LOADING_EXPENSES_CHECKING_TEXT })).toBeNull();
    });
    expect(expenseDescs()).toEqual(['Fromager', 'Marché', 'Supermarché', 'Primeur']);
  });

  it('checked-order-07 remet une dépense décochée parmi les non cochées, par ordre alphabétique', async () => {
    shellDocument();
    const month = mapApiMonthPayloadToView({
      id: '52bd55a5-9fb6-4f49-a56e-9a965985cf2e',
      date: '2026-03-01T00:00:00.000Z',
      dashboard: {
        account: { currentBalance: 4000, forecastBalance: 150.3 },
        weeks: { weeklyBudgets: [{ weekId: 'w-1', weekName: 'Courses', initialBalance: 500, currentBalance: 300 }] },
      },
      account: {
        id: 'a66640a1-ab8e-472e-bdf9-5ba8207a8f2b',
        currentBalance: 4000,
        outflows: [],
        weeklyBudgets: [
          {
            id: 'w-1',
            name: 'Courses',
            pendingFrom: null,
            expenses: [
              { id: 'e-1', amount: 30, label: 'Marché', isChecked: false, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-2', amount: 15, label: 'Primeur', isChecked: true, checkedAt: '2026-03-10T08:00:00.000Z', date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-3', amount: 80, label: 'Supermarché', isChecked: true, checkedAt: '2026-03-12T08:00:00.000Z', date: '2026-03-02T10:00:00.000Z' },
              { id: 'e-4', amount: 40, label: 'Fromager', isChecked: false, checkedAt: null, date: '2026-03-02T10:00:00.000Z' },
            ],
          },
        ],
      },
    });
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Mes budgets', level: 1 })).toBeTruthy();
    });
    const primeur = Array.from(document.getElementsByTagName('buddj-expense-item')).find((el) => el.getAttribute('desc') === 'Primeur');

    fireEvent.click(within(primeur as HTMLElement).getByRole('checkbox'));

    expect(expenseDescs()).toEqual(['Fromager', 'Marché', 'Primeur', 'Supermarché']);
    await waitFor(() => {
      expect(screen.getByRole('status', { name: LOADING_EXPENSES_CHECKING_TEXT })).toBeTruthy();
    });
    await waitFor(() => {
      expect(screen.queryByRole('status', { name: LOADING_EXPENSES_CHECKING_TEXT })).toBeNull();
    });
    expect(expenseDescs()).toEqual(['Fromager', 'Marché', 'Primeur', 'Supermarché']);
  });
});
