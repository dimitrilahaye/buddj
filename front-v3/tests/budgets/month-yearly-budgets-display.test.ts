import { describe, it, expect, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/dom';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createMonthServiceFromInMemory } from '../../src/adapters/month-service-from-in-memory.js';
import { mapApiMonthPayloadToView, type ApiMonthPayload } from '../../src/adapters/map-api-month-to-view.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-confirm-modal id="delete-confirm-modal"></buddj-confirm-modal>
    <buddj-summary-bar balance-value="0" date="" projected-balance="0"></buddj-summary-bar>
    <buddj-budget-add-drawer id="budget-add-drawer"></buddj-budget-add-drawer>
    <main id="screen-outlet" role="main"></main>
  `;
}

function monthWithYearlyBudgets(): ApiMonthPayload {
  return {
    id: '52bd55a5-9fb6-4f49-a56e-9a965985cf2e',
    date: '2026-03-01T00:00:00.000Z',
    dashboard: {
      account: { currentBalance: 4000, forecastBalance: 150.3 },
      weeks: {
        weeklyBudgets: [
          { weekId: 'wb-1', initialBalance: 300 },
          { weekId: 'wb-2', initialBalance: 500 },
          { weekId: 'wb-3', initialBalance: 80 },
        ],
      },
    },
    account: {
      id: 'a66640a1-ab8e-472e-bdf9-5ba8207a8f2b',
      currentBalance: 4000,
      outflows: [],
      weeklyBudgets: [
        { id: 'wb-1', name: '🛒 Courses', pendingFrom: null, isYearly: false, expenses: [] },
        { id: 'wb-2', name: '🎁 Cadeaux de Noël', pendingFrom: null, isYearly: true, expenses: [] },
        { id: 'wb-3', name: '⛽ Essence', pendingFrom: '2026-02-01T00:00:00.000Z', isYearly: false, expenses: [] },
      ],
    },
  };
}

describe('budgets annuels du mois', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('les affiche entre les budgets des mois précédents et ceux du mois', async () => {
    shellDocument();
    const month = mapApiMonthPayloadToView(monthWithYearlyBudgets());
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Budgets annuels', level: 2 })).toBeTruthy();
    });

    const titles = screen
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent)
      .filter((t) => t?.startsWith('Budgets'));
    expect(titles).toEqual(['Budgets des mois précédents', 'Budgets annuels', 'Budgets de Mars 2026']);
    const yearlyGroup = screen.getByRole('heading', { name: 'Budgets annuels', level: 2 }).closest('.budget-group');
    const yearlyNames = Array.from(yearlyGroup?.querySelectorAll('buddj-budget-card') ?? []).map((el) =>
      el.getAttribute('name'),
    );
    expect(yearlyNames).toEqual(['Cadeaux de Noël']);
  });

  it('les distingue visuellement des autres budgets', async () => {
    shellDocument();
    const month = mapApiMonthPayloadToView(monthWithYearlyBudgets());
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Budgets annuels', level: 2 })).toBeTruthy();
    });

    const groupOf = (title: string) =>
      screen.getByRole('heading', { name: title, level: 2 }).closest('.budget-group');
    expect(groupOf('Budgets annuels')?.classList.contains('budget-group--annual')).toBe(true);
    expect(groupOf('Budgets des mois précédents')?.classList.contains('budget-group--annual')).toBe(false);
    expect(groupOf('Budgets de Mars 2026')?.classList.contains('budget-group--annual')).toBe(false);
  });
});
