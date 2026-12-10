import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createMonthServiceFromInMemory } from '../../src/adapters/month-service-from-in-memory.js';
import { createTemplateServiceFromInMemory } from '../../src/adapters/template-service-from-in-memory.js';
import { createYearlyOutflowsServiceFromInMemory } from '../../src/adapters/yearly-outflows-service-from-in-memory.js';
import { createSpendingTrackerServiceFromInMemory } from '../../src/adapters/spending-tracker-service-from-in-memory.js';
import { createSavingsAccountServiceFromInMemory } from '../../src/adapters/savings-account-service-from-in-memory.js';
import { createOverviewSimulationServiceFromInMemory } from '../../src/adapters/overview-simulation-service-from-in-memory.js';
import type { ProjectService } from '../../src/application/project/project-service.js';
import type { MonthView } from '../../src/application/month/month-view.js';
import type { TemplateView } from '../../src/application/template/template-view.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';

const MONTH_ID = '52bd55a5-9fb6-4f49-a56e-9a965985cf2e';
const TEMPLATE_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-confirm-modal id="delete-confirm-modal"></buddj-confirm-modal>
    <main id="screen-outlet" role="main"></main>
  `;
}

function month(): MonthView {
  return {
    id: MONTH_ID,
    isoDate: '2026-03-01T00:00:00.000Z',
    displayLabel: 'Mars 2026',
    currentBalance: 1000,
    projectedBalance: 500,
    budgetGroups: [],
    chargeGroups: [],
    outflows: [],
  };
}

function template({ isDefault }: { isDefault: boolean }): TemplateView {
  return {
    id: TEMPLATE_ID,
    name: '📆 Modèle test',
    isDefault,
    month: '2026-01-01T00:00:00.000Z',
    startingBalance: 0,
    outflows: [],
    budgets: [],
  };
}

const projectServiceEmpty: ProjectService = {
  getAllByCategory: async () => [],
  create: async () => {
    throw new Error('non utilisé');
  },
  update: async () => {
    throw new Error('non utilisé');
  },
  addAmount: async () => {
    throw new Error('non utilisé');
  },
  rollback: async () => {
    throw new Error('non utilisé');
  },
  reApply: async () => {
    throw new Error('non utilisé');
  },
  remove: async () => undefined,
};

function startOn({ path, isDefaultTemplate = true }: { path: string; isDefaultTemplate?: boolean }): void {
  shellDocument();
  window.history.replaceState(null, '', path);
  bootstrap({
    authService: createAuthServiceFromInMemory(true),
    monthService: createMonthServiceFromInMemory({ months: [month()] }),
    templateService: createTemplateServiceFromInMemory({
      templates: [template({ isDefault: isDefaultTemplate })],
      delayMs: 0,
    }),
    yearlyOutflowsService: createYearlyOutflowsServiceFromInMemory({}),
    projectService: projectServiceEmpty,
    spendingTrackerService: createSpendingTrackerServiceFromInMemory(),
    savingsAccountService: createSavingsAccountServiceFromInMemory(),
    overviewSimulationService: createOverviewSimulationServiceFromInMemory(),
  });
}

async function infoButton(screenTitle: string): Promise<HTMLElement> {
  return screen.findByRole('button', { name: `À propos de l’écran ${screenTitle}` }, { timeout: 2000 });
}

function infoDialog(screenTitle: string): HTMLElement {
  return screen.getByRole('dialog', { name: screenTitle });
}

function isOpen(dialogTitle: string): boolean {
  return document.querySelector('buddj-screen-info-drawer')?.classList.contains('charge-add-drawer--open') === true
    && infoDialog(dialogTitle) !== null;
}

describe('infos des écrans', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-03-15T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    document.querySelector('buddj-screen-info-drawer')?.remove();
  });

  it.each([
    { path: `/budgets/${MONTH_ID}`, title: 'Mes budgets' },
    { path: `/outflows/${MONTH_ID}`, title: 'Charges récurrentes' },
    { path: '/archived', title: 'Mois archivés' },
    { path: '/new-month', title: 'Créer un nouveau mois' },
    { path: '/templates', title: 'Gérer les templates' },
    { path: `/templates/${TEMPLATE_ID}`, title: 'Détail du template' },
    { path: '/annual-outflows', title: 'Sorties annuelles' },
    { path: '/savings', title: 'Économies' },
    { path: '/reimbursements', title: 'Remboursements' },
    { path: '/savings-accounts', title: 'Épargnes' },
    { path: '/savings-tracker', title: 'Suivi des épargnes' },
    { path: '/spending-tracker', title: 'Suivi des dépenses' },
    { path: '/overview', title: 'Simulations' },
    { path: '/overview/new', title: 'Simulation' },
  ])('info-01 : le titre de l’écran $title porte un bouton d’explication', async ({ path, title }) => {
    startOn({ path });

    const button = await infoButton(title);

    expect(button.closest('h1, header')).toBeTruthy();
  });

  it('info-02 : un clic sur le bouton ouvre un drawer titré comme l’écran avec son explication', async () => {
    startOn({ path: '/annual-outflows' });

    fireEvent.click(await infoButton('Sorties annuelles'));

    const dialog = infoDialog('Sorties annuelles');
    expect(within(dialog).getByRole('heading', { name: 'Sorties annuelles' })).toBeTruthy();
    expect(within(dialog).getByText(/s’ajoutent d’elles-mêmes au mois concerné/)).toBeTruthy();
    expect(isOpen('Sorties annuelles')).toBe(true);
  });

  it.each([
    { how: 'le fond', close: () => fireEvent.click(document.querySelector('[data-screen-info-backdrop]')!) },
    { how: 'Échap', close: () => fireEvent.keyDown(infoDialog('Mois archivés'), { key: 'Escape' }) },
  ])('info-03 : $how ferme le drawer', async ({ close }) => {
    startOn({ path: '/archived' });
    fireEvent.click(await infoButton('Mois archivés'));
    expect(isOpen('Mois archivés')).toBe(true);

    close();

    expect(document.querySelector('buddj-screen-info-drawer')?.classList.contains('charge-add-drawer--open')).toBe(false);
  });

  it('info-04 : l’écran templates n’affiche plus l’encart explicatif, son texte est dans le drawer', async () => {
    startOn({ path: '/templates' });
    const button = await infoButton('Gérer les templates');

    expect(screen.queryByRole('note', { name: 'À quoi servent les templates' })).toBeNull();

    fireEvent.click(button);
    expect(
      within(infoDialog('Gérer les templates')).getByText(/Un template regroupe des charges et des budgets qui reviennent chaque mois/),
    ).toBeTruthy();
  });

  it('info-05 : l’alerte « Aucun template par défaut » reste affichée', async () => {
    startOn({ path: '/templates', isDefaultTemplate: false });

    await waitFor(() => {
      const note = screen.getByRole('note', { name: 'Aucun template par défaut' });
      expect(note.hidden).toBe(false);
    });
  });
});
