import { describe, it, expect, beforeEach } from 'vitest';
import { screen, waitFor, fireEvent } from '@testing-library/dom';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createMonthServiceFromInMemory } from '../../src/adapters/month-service-from-in-memory.js';
import { mapApiMonthPayloadToView, type ApiMonthPayload } from '../../src/adapters/map-api-month-to-view.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-confirm-modal id="delete-confirm-modal"></buddj-confirm-modal>
    <buddj-confirm-modal id="archive-month-confirm"></buddj-confirm-modal>
    <buddj-month-search-drawer id="month-search-drawer"></buddj-month-search-drawer>
    <buddj-summary-bar balance-value="0" date="" projected-balance="0"></buddj-summary-bar>
    <buddj-charge-add-drawer id="charge-add-drawer"></buddj-charge-add-drawer>
    <main id="screen-outlet" role="main"></main>
  `;
}

function monthWithYearlyOutflows(): ApiMonthPayload {
  return {
    id: '52bd55a5-9fb6-4f49-a56e-9a965985cf2e',
    date: '2026-03-01T00:00:00.000Z',
    dashboard: {
      account: { currentBalance: 4000, forecastBalance: 150.3 },
      weeks: { weeklyBudgets: [] },
    },
    account: {
      id: 'a66640a1-ab8e-472e-bdf9-5ba8207a8f2b',
      currentBalance: 4000,
      outflows: [
        { id: 'o-1', amount: 748.32, label: '🏠 Loyer', isChecked: false, pendingFrom: null, isYearly: false },
        { id: 'o-2', amount: 120, label: '🧾 Taxe foncière', isChecked: false, pendingFrom: null, isYearly: true },
        { id: 'o-3', amount: 61.37, label: 'Assurance Horizon', isChecked: true, pendingFrom: '2026-02', isYearly: false },
      ],
      weeklyBudgets: [],
    },
  };
}

async function openOutflowsScreen(monthId: string): Promise<void> {
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: 'Mes budgets', level: 1 })).toBeTruthy();
  });
  const goOutflows = document.createElement('a');
  goOutflows.setAttribute('href', `/outflows/${monthId}`);
  document.body.appendChild(goOutflows);
  fireEvent.click(goOutflows);
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: 'Charges récurrentes', level: 1 })).toBeTruthy();
  });
}

describe('charges annuelles du mois', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('les affiche entre les charges des mois précédents et celles du mois', async () => {
    shellDocument();
    const month = mapApiMonthPayloadToView(monthWithYearlyOutflows());
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });

    await openOutflowsScreen(month.id);

    const titles = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(titles).toEqual(['Charges des mois précédents', 'Charges annuelles', 'Charges de Mars 2026']);
    const yearlyGroup = screen.getByRole('heading', { name: 'Charges annuelles', level: 2 }).closest('.charge-group');
    const yearlyLabels = Array.from(yearlyGroup?.querySelectorAll('buddj-charge-item') ?? []).map((el) =>
      el.getAttribute('label'),
    );
    expect(yearlyLabels).toEqual(['Taxe foncière']);
  });

  it('les distingue visuellement des autres charges', async () => {
    shellDocument();
    const month = mapApiMonthPayloadToView(monthWithYearlyOutflows());
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });

    await openOutflowsScreen(month.id);

    const groupOf = (title: string) =>
      screen.getByRole('heading', { name: title, level: 2 }).closest('.charge-group');
    expect(groupOf('Charges annuelles')?.classList.contains('charge-group--annual')).toBe(true);
    expect(groupOf('Charges des mois précédents')?.classList.contains('charge-group--annual')).toBe(false);
    expect(groupOf('Charges de Mars 2026')?.classList.contains('charge-group--annual')).toBe(false);
  });

  it('garde le bouton d’ajout de charge quand le mois n’a que des charges annuelles', async () => {
    shellDocument();
    const payload = monthWithYearlyOutflows();
    payload.account.outflows = (payload.account.outflows ?? []).filter((o) => o.isYearly);
    const month = mapApiMonthPayloadToView(payload);
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [month] }),
    });

    await openOutflowsScreen(month.id);

    expect(screen.getByRole('button', { name: 'Ajouter une charge récurrente' })).toBeTruthy();
  });
});
