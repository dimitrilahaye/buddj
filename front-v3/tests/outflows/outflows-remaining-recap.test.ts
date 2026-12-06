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

function monthWithOutflows(outflows: ApiMonthPayload['account']['outflows']): ApiMonthPayload {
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
      outflows,
      weeklyBudgets: [],
    },
  };
}

async function openOutflowsScreen(dto: ApiMonthPayload): Promise<void> {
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

describe('reste à prélever sur l’écran des charges', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('affiche la somme des charges non cochées, mois précédents compris', async () => {
    shellDocument();
    await openOutflowsScreen(
      monthWithOutflows([
        { id: 'o-1', amount: 748.32, label: '🏠 Loyer', isChecked: false, pendingFrom: null },
        { id: 'o-2', amount: 45, label: '🚋 Tandem', isChecked: true, pendingFrom: null },
        { id: 'o-3', amount: 61.37, label: 'Assurance Horizon', isChecked: false, pendingFrom: '2026-02' },
        { id: 'o-4', amount: 10, label: 'StreamFlix', isChecked: true, pendingFrom: '2026-02' },
      ]),
    );

    expect(screen.getByText('809,69 € à prélever')).toBeTruthy();
  });

  it('met à jour le reste à prélever quand une charge est cochée', async () => {
    shellDocument();
    await openOutflowsScreen(
      monthWithOutflows([
        { id: 'o-1', amount: 100, label: '🏠 Loyer', isChecked: false, pendingFrom: null },
        { id: 'o-2', amount: 26.21, label: 'Logiciel Pro', isChecked: false, pendingFrom: null },
      ]),
    );
    expect(screen.getByText('126,21 € à prélever')).toBeTruthy();

    const loyer = Array.from(document.getElementsByTagName('buddj-charge-item')).find(
      (el) => el.getAttribute('label') === 'Loyer',
    );
    fireEvent.click(within(loyer as HTMLElement).getByRole('checkbox'));

    await waitFor(() => {
      expect(screen.getByText('26,21 € à prélever')).toBeTruthy();
    });
  });
});
