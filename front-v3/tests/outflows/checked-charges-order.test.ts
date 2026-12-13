import { describe, it, expect, beforeEach } from 'vitest';
import { screen, waitFor, fireEvent, within } from '@testing-library/dom';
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

function chargeLabels(): string[] {
  return Array.from(document.getElementsByTagName('buddj-charge-item')).map((el) => el.getAttribute('label') ?? '');
}

async function openOutflowsOf(dto: ApiMonthPayload): Promise<void> {
  const month = mapApiMonthPayloadToView(dto);
  bootstrap({
    authService: createAuthServiceFromInMemory(true),
    monthService: createMonthServiceFromInMemory({ months: [month] }),
  });
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: 'Mes budgets', level: 1 })).toBeTruthy();
  });
  const goOutflows = document.createElement('a');
  goOutflows.setAttribute('href', `/outflows/${month.id}`);
  document.body.appendChild(goOutflows);
  fireEvent.click(goOutflows);
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: 'Charges récurrentes', level: 1 })).toBeTruthy();
  });
}

describe('ordre des charges cochées', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('checked-order-04 affiche les cochées de la plus récente à la plus ancienne, les non datées en dernier par ordre alphabétique', async () => {
    shellDocument();
    await openOutflowsOf({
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
          { id: 'o-1', amount: 30, label: 'Gym', isChecked: false, checkedAt: null, pendingFrom: null },
          { id: 'o-2', amount: 20, label: 'Eau', isChecked: true, checkedAt: null, pendingFrom: null },
          { id: 'o-3', amount: 15, label: 'Box', isChecked: true, checkedAt: '2026-03-10T08:00:00.000Z', pendingFrom: null },
          { id: 'o-4', amount: 800, label: 'Loyer', isChecked: true, checkedAt: '2026-03-12T08:00:00.000Z', pendingFrom: null },
          { id: 'o-5', amount: 40, label: 'Assurance', isChecked: false, checkedAt: null, pendingFrom: null },
          { id: 'o-6', amount: 60, label: 'Cantine', isChecked: true, checkedAt: null, pendingFrom: null },
        ],
        weeklyBudgets: [],
      },
    });

    expect(chargeLabels()).toEqual(['Assurance', 'Gym', 'Loyer', 'Box', 'Cantine', 'Eau']);
  });

  it('checked-order-06 place une charge tout juste cochée en tête des cochées, avant et après la réponse du serveur', async () => {
    shellDocument();
    await openOutflowsOf({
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
          { id: 'o-1', amount: 30, label: 'Gym', isChecked: false, checkedAt: null, pendingFrom: null },
          { id: 'o-2', amount: 15, label: 'Box', isChecked: true, checkedAt: '2026-03-10T08:00:00.000Z', pendingFrom: null },
          { id: 'o-3', amount: 800, label: 'Loyer', isChecked: true, checkedAt: '2026-03-12T08:00:00.000Z', pendingFrom: null },
          { id: 'o-4', amount: 40, label: 'Assurance', isChecked: false, checkedAt: null, pendingFrom: null },
        ],
        weeklyBudgets: [],
      },
    });
    const gym = Array.from(document.getElementsByTagName('buddj-charge-item')).find((el) => el.getAttribute('label') === 'Gym');

    fireEvent.click(within(gym as HTMLElement).getByRole('checkbox'));

    expect(chargeLabels()).toEqual(['Assurance', 'Gym', 'Loyer', 'Box']);
    await waitFor(() => {
      expect(screen.getByRole('status', { name: 'La charge a bien été mise à jour' })).toBeTruthy();
    });
    expect(chargeLabels()).toEqual(['Assurance', 'Gym', 'Loyer', 'Box']);
  });

  it('checked-order-07 remet une charge décochée parmi les non cochées, par ordre alphabétique', async () => {
    shellDocument();
    await openOutflowsOf({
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
          { id: 'o-1', amount: 30, label: 'Gym', isChecked: false, checkedAt: null, pendingFrom: null },
          { id: 'o-2', amount: 15, label: 'Box', isChecked: true, checkedAt: '2026-03-10T08:00:00.000Z', pendingFrom: null },
          { id: 'o-3', amount: 800, label: 'Loyer', isChecked: true, checkedAt: '2026-03-12T08:00:00.000Z', pendingFrom: null },
          { id: 'o-4', amount: 40, label: 'Assurance', isChecked: false, checkedAt: null, pendingFrom: null },
        ],
        weeklyBudgets: [],
      },
    });
    const box = Array.from(document.getElementsByTagName('buddj-charge-item')).find((el) => el.getAttribute('label') === 'Box');

    fireEvent.click(within(box as HTMLElement).getByRole('checkbox'));

    expect(chargeLabels()).toEqual(['Assurance', 'Box', 'Gym', 'Loyer']);
    await waitFor(() => {
      expect(screen.getByRole('status', { name: 'La charge a bien été mise à jour' })).toBeTruthy();
    });
    expect(chargeLabels()).toEqual(['Assurance', 'Box', 'Gym', 'Loyer']);
  });
});
