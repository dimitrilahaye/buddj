/**
 * Simulations enregistrées de la vue d’ensemble : liste, nouvelle simulation, ouverture et suppression,
 * via bootstrap + services in-memory.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { chooseMenuAction } from '../helpers/line-menu.js';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createTemplateServiceFromInMemory } from '../../src/adapters/template-service-from-in-memory.js';
import { createYearlyOutflowsServiceFromInMemory } from '../../src/adapters/yearly-outflows-service-from-in-memory.js';
import { createOverviewSimulationServiceFromInMemory } from '../../src/adapters/overview-simulation-service-from-in-memory.js';
import type { OverviewSimulationView } from '../../src/application/overview/overview-simulation-service.js';
import type { TemplateView } from '../../src/application/template/template-view.js';
import { createEmptyYearlyOutflowsView } from '../../src/application/yearly-outflows/yearly-outflows-view.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';
import { monthServiceEmpty } from '../helpers/month-service-empty.js';

const ALL_MONTHS = [...Array(12).keys()];

/** Le template a changé depuis l’enregistrement : la simulation garde sa copie. */
function currentTemplate(): TemplateView {
  return {
    id: 'tpl-perso',
    name: 'Perso',
    isDefault: true,
    month: '2026-01-01T00:00:00.000Z',
    startingBalance: 0,
    outflows: [{ id: 'loyer', label: '🏠 Loyer', amount: 900, isChecked: false, pendingFrom: null }],
    budgets: [],
  };
}

function withCar(): OverviewSimulationView {
  return {
    id: 'with-car',
    name: 'Année avec voiture',
    salary: 2000,
    templateName: 'Perso',
    lines: [
      { id: 'loyer', kind: 'charge', origin: 'template', label: '🏠 Loyer', amount: 700, months: ALL_MONTHS, monthAmounts: [{ month: 8, amount: 850 }] },
      { id: 'essence', kind: 'budget', origin: 'added', label: '⛽ Essence', amount: 100, months: ALL_MONTHS, monthAmounts: [] },
    ],
    exclusions: [{ lineId: 'essence', month: 7 }],
  };
}

function quiet(): OverviewSimulationView {
  return { id: 'quiet', name: 'Année tranquille', salary: 1500, templateName: 'Perso', lines: [], exclusions: [] };
}

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-confirm-modal id="delete-confirm-modal"></buddj-confirm-modal>
    <buddj-calculator-drawer id="calculator-drawer"></buddj-calculator-drawer>
    <buddj-emoji-picker-drawer id="emoji-picker-drawer"></buddj-emoji-picker-drawer>
    <buddj-overview-simulation-add-drawer id="overview-simulation-add-drawer"></buddj-overview-simulation-add-drawer>
    <buddj-overview-amount-edit-drawer id="overview-amount-edit-drawer"></buddj-overview-amount-edit-drawer>
    <main id="screen-outlet" role="main"></main>
    <buddj-nav></buddj-nav>
    <buddj-burger-panel id="burger-panel"></buddj-burger-panel>
  `;
}

function start({
  path = '/overview',
  simulations = [withCar(), quiet()],
}: { path?: string; simulations?: OverviewSimulationView[] } = {}) {
  shellDocument();
  window.history.replaceState(null, '', path);
  const overviewSimulationService = createOverviewSimulationServiceFromInMemory({ simulations });
  bootstrap({
    authService: createAuthServiceFromInMemory(true),
    monthService: monthServiceEmpty,
    templateService: createTemplateServiceFromInMemory({ templates: [currentTemplate()], delayMs: 0 }),
    yearlyOutflowsService: createYearlyOutflowsServiceFromInMemory({ initial: createEmptyYearlyOutflowsView(), delayMs: 0 }),
    overviewSimulationService,
  });
  return { overviewSimulationService };
}

function outlet(): HTMLElement {
  return document.getElementById('screen-outlet')!;
}

function simulationList(): HTMLElement {
  return within(outlet()).getByRole('region', { name: 'Simulations enregistrées' });
}

async function listedNames(): Promise<string[]> {
  return waitFor(() => {
    const links = within(simulationList()).getAllByRole('link');
    return links.map((l) => l.querySelector('buddj-line-item')!.getAttribute('label')!);
  });
}

async function editor(): Promise<HTMLElement> {
  return waitFor(() => {
    const main = outlet().querySelector<HTMLElement>('#overview')!;
    expect(within(main).getByRole('group', { name: 'Décembre' })).toBeTruthy();
    return main;
  });
}

function monthTotal({ main, month }: { main: HTMLElement; month: string }): string {
  return within(within(main).getByRole('group', { name: month }))
    .getByRole('status', { name: `Total des sorties de ${month}` })
    .textContent!.trim();
}

describe('vue d’ensemble, simulations enregistrées', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
  });

  it('liste les simulations sous le bouton pour en commencer une nouvelle', async () => {
    start();
    expect(await listedNames()).toEqual(['Année avec voiture', 'Année tranquille']);
    const newButton = within(outlet()).getByRole('button', { name: '+ Commencer une nouvelle simulation' });
    expect(newButton.compareDocumentPosition(within(simulationList()).getAllByRole('link')[0]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('indique qu’il n’y a encore aucune simulation', async () => {
    start({ simulations: [] });
    await waitFor(() => {
      expect(within(outlet()).getByText('Aucune simulation pour l’instant.')).toBeTruthy();
    });
  });

  it('commence une nouvelle simulation à partir du template par défaut', async () => {
    start();
    await listedNames();
    fireEvent.click(within(outlet()).getByRole('button', { name: '+ Commencer une nouvelle simulation' }));
    const main = await editor();
    expect(window.location.pathname).toBe('/overview/new');
    expect(monthTotal({ main, month: 'Janvier' })).toBe('900,00 €');
  });

  it('ouvre une simulation enregistrée avec sa copie figée, son salaire, ses montants et ses exclusions', async () => {
    start();
    await listedNames();
    fireEvent.click(within(simulationList()).getAllByRole('link')[0]!);
    const main = await editor();
    expect(window.location.pathname).toBe('/overview/with-car');
    expect(within(main).getByRole('button', { name: 'Salaire (ouvrir la calculatrice)' }).textContent?.trim()).toBe('2000,00 €');
    expect(monthTotal({ main, month: 'Janvier' })).toBe('800,00 €');
    expect(monthTotal({ main, month: 'Août' })).toBe('700,00 €');
    expect(monthTotal({ main, month: 'Septembre' })).toBe('950,00 €');
    expect(screen.queryByRole('button', { name: 'Annuler les modifications' })).toBeNull();
  });

  it('ouvre directement une simulation par son adresse', async () => {
    start({ path: '/overview/quiet' });
    const main = await editor();
    expect(within(main).getByRole('button', { name: 'Salaire (ouvrir la calculatrice)' }).textContent?.trim()).toBe('1500,00 €');
  });

  it('revient à la liste quand la simulation n’existe plus', async () => {
    start({ path: '/overview/unknown' });
    await waitFor(() => {
      expect(window.location.pathname).toBe('/overview');
    });
    expect(await listedNames()).toEqual(['Année avec voiture', 'Année tranquille']);
    expect(screen.getByText('Cette simulation n’existe plus')).toBeTruthy();
  });

  it('revient à la liste par le lien de l’éditeur', async () => {
    start({ path: '/overview/quiet' });
    const main = await editor();
    fireEvent.click(within(main).getByRole('link', { name: '← Toutes les simulations' }));
    expect(await listedNames()).toEqual(['Année avec voiture', 'Année tranquille']);
    expect(window.location.pathname).toBe('/overview');
  });

  it('supprime une simulation après confirmation', async () => {
    const { overviewSimulationService } = start();
    await listedNames();
    const trigger = within(simulationList()).getByRole('button', { name: 'Actions sur « Année tranquille »' });
    chooseMenuAction(trigger.closest('buddj-actions-dropdown')!, 'Supprimer');
    const modal = screen.getByRole('dialog', { name: 'Supprimer la simulation « Année tranquille » ?' });
    fireEvent.click(within(modal).getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => {
      expect(within(simulationList()).getAllByRole('link')).toHaveLength(1);
    });
    expect(overviewSimulationService.saved().map((s) => s.name)).toEqual(['Année avec voiture']);
    expect(screen.getByText('Simulation supprimée')).toBeTruthy();
    expect(window.location.pathname).toBe('/overview');
  });

  it('ne supprime rien si on annule', async () => {
    const { overviewSimulationService } = start();
    await listedNames();
    const trigger = within(simulationList()).getByRole('button', { name: 'Actions sur « Année tranquille »' });
    chooseMenuAction(trigger.closest('buddj-actions-dropdown')!, 'Supprimer');
    const modal = screen.getByRole('dialog', { name: 'Supprimer la simulation « Année tranquille » ?' });
    fireEvent.click(within(modal).getByRole('button', { name: 'Annuler' }));
    expect(overviewSimulationService.saved()).toHaveLength(2);
  });
});
