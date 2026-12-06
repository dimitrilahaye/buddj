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
    name: '🚙 Année avec voiture',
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
  return { id: 'quiet', name: '🌿 Année tranquille', salary: 1500, templateName: 'Perso', lines: [], exclusions: [] };
}

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-confirm-modal id="delete-confirm-modal"></buddj-confirm-modal>
    <buddj-calculator-drawer id="calculator-drawer"></buddj-calculator-drawer>
    <buddj-emoji-picker-drawer id="emoji-picker-drawer"></buddj-emoji-picker-drawer>
    <buddj-overview-simulation-add-drawer id="overview-simulation-add-drawer"></buddj-overview-simulation-add-drawer>
    <buddj-overview-amount-edit-drawer id="overview-amount-edit-drawer"></buddj-overview-amount-edit-drawer>
    <buddj-overview-simulation-name-drawer id="overview-simulation-name-drawer"></buddj-overview-simulation-name-drawer>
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
    expect(monthPanel({ main, month: 'Décembre' })).toBeTruthy();
    return main;
  });
}

/** Choisit le mois dans la grille des soldes et renvoie son panneau. */
function monthPanel({ main, month }: { main: HTMLElement; month: string }): HTMLElement {
  const grid = within(main).getByRole('tablist', { name: 'Soldes par mois' });
  fireEvent.click(within(grid).getByRole('tab', { name: new RegExp(`^${month} :`) }));
  return within(main).getByRole('tabpanel', { name: month });
}

function monthTotal({ main, month }: { main: HTMLElement; month: string }): string {
  return within(monthPanel({ main, month }))
    .getByRole('status', { name: `Total des sorties de ${month}` })
    .textContent!.trim();
}

async function typeOnCalculator(digits: string[]): Promise<void> {
  const calc = document.getElementById('calculator-drawer')!;
  await waitFor(() => {
    expect(calc.classList.contains('calculator-drawer--open')).toBe(true);
  });
  fireEvent.click(calc.querySelector('[data-action="clear"]')!);
  for (const digit of digits) fireEvent.click(calc.querySelector(`[data-digit="${digit}"]`)!);
  const validate = Array.from(calc.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Valider');
  fireEvent.click(validate!);
}

async function enterSalary({ main, digits }: { main: HTMLElement; digits: string[] }): Promise<void> {
  fireEvent.click(within(main).getByRole('button', { name: 'Salaire (ouvrir la calculatrice)' }));
  await typeOnCalculator(digits);
}

function salary(main: HTMLElement): string {
  return within(main).getByRole('button', { name: 'Salaire (ouvrir la calculatrice)' }).textContent!.trim();
}

function nameInput(main: HTMLElement): HTMLInputElement {
  return within(main).getByRole('textbox', { name: 'Nom de la simulation' }) as HTMLInputElement;
}

/** Le bouton est en haut, sous le bilan, et en bas, après les mois. */
function nameEmoji(main: HTMLElement): HTMLElement {
  return within(main).getByRole('button', { name: 'Choisir l’emoji de la simulation' });
}

function updateButtons(main: HTMLElement): HTMLButtonElement[] {
  return within(main).getAllByRole('button', { name: 'Mettre à jour la simulation' }) as HTMLButtonElement[];
}

function updateButton(main: HTMLElement): HTMLButtonElement {
  return updateButtons(main)[0]!;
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

  it('liste les simulations avec leur emoji sous le bouton pour en commencer une nouvelle', async () => {
    start();
    expect(await listedNames()).toEqual(['Année avec voiture', 'Année tranquille']);
    expect(
      within(simulationList()).getAllByRole('link').map((l) => l.querySelector('buddj-line-item')!.getAttribute('icon')),
    ).toEqual(['🚙', '🌿']);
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
    expect(overviewSimulationService.saved().map((s) => s.name)).toEqual(['🚙 Année avec voiture']);
    expect(screen.getByText('Simulation supprimée')).toBeTruthy();
    expect(window.location.pathname).toBe('/overview');
  });

  it('sauvegarde une nouvelle simulation sous le nom demandé', async () => {
    const { overviewSimulationService } = start({ path: '/overview/new' });
    let main = await editor();
    expect(within(main).queryByRole('textbox', { name: 'Nom de la simulation' })).toBeNull();
    await enterSalary({ main, digits: ['2', '5', '0', '0'] });

    const saveButtons = within(main).getAllByRole('button', { name: 'Sauvegarder la simulation' });
    expect(saveButtons).toHaveLength(2);
    expect(saveButtons[1]!.compareDocumentPosition(monthPanel({ main, month: 'Décembre' })) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    fireEvent.click(saveButtons[1]!);
    const drawer = screen.getByRole('dialog', { name: 'Sauvegarder la simulation' });
    expect(within(drawer).getByRole('button', { name: 'Choisir un emoji' }).textContent?.trim()).toBe('📊');
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));
    expect(screen.getByText('Le nom de la simulation est requis')).toBeTruthy();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Choisir un emoji' }));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choisir un emoji' })).getByRole('button', { name: 'Choisir 🚗' }));
    fireEvent.input(within(drawer).getByRole('textbox', { name: 'Nom' }), { target: { value: '  Année avec moto ' } });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/overview/simulation-1');
    });
    main = await editor();
    expect(nameInput(main).value).toBe('Année avec moto');
    expect(nameEmoji(main).textContent).toBe('🚗');
    expect(salary(main)).toBe('2500,00 €');
    expect(updateButtons(main).every((b) => b.disabled)).toBe(true);
    expect(screen.getByText('Simulation sauvegardée')).toBeTruthy();
    expect(overviewSimulationService.saved()[0]).toMatchObject({ name: '🚗 Année avec moto', salary: 2500, templateName: 'Perso' });
    expect(overviewSimulationService.saved()[0]!.lines.map((l) => [l.label, l.amount])).toEqual([['🏠 Loyer', 900]]);
  });

  it('met à jour une simulation enregistrée, nom et emoji compris', async () => {
    const { overviewSimulationService } = start({ path: '/overview/with-car' });
    const main = await editor();
    expect(nameInput(main).value).toBe('Année avec voiture');
    expect(nameEmoji(main).textContent).toBe('🚙');
    expect(updateButton(main).disabled).toBe(true);

    fireEvent.click(nameEmoji(main));
    fireEvent.click(within(screen.getByRole('dialog', { name: 'Choisir un emoji' })).getByRole('button', { name: 'Choisir 🚗' }));
    fireEvent.input(nameInput(main), { target: { value: 'Année avec la vieille voiture' } });
    await enterSalary({ main, digits: ['2', '2', '0', '0'] });
    await waitFor(() => {
      expect(updateButton(main).disabled).toBe(false);
    });
    fireEvent.click(updateButton(main));

    await waitFor(() => {
      expect(screen.getByText('Simulation mise à jour')).toBeTruthy();
    });
    expect(updateButton(main).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Annuler les modifications' })).toBeNull();
    expect(overviewSimulationService.saved()[0]).toMatchObject({ name: '🚗 Année avec la vieille voiture', salary: 2200 });
    expect(window.location.pathname).toBe('/overview/with-car');
  });

  it('ne met pas à jour une simulation sans nom', async () => {
    start({ path: '/overview/with-car' });
    const main = await editor();
    fireEvent.input(nameInput(main), { target: { value: '   ' } });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Annuler les modifications' })).toBeTruthy();
    });
    expect(updateButton(main).disabled).toBe(true);
  });

  it('annule les modifications non enregistrées et revient à la dernière version enregistrée', async () => {
    start({ path: '/overview/with-car' });
    const main = await editor();
    fireEvent.input(nameInput(main), { target: { value: 'Brouillon' } });
    await enterSalary({ main, digits: ['3', '0', '0', '0'] });
    await waitFor(() => {
      expect(salary(main)).toBe('3000,00 €');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Annuler les modifications' }));

    await waitFor(() => {
      expect(salary(main)).toBe('2000,00 €');
    });
    expect(nameInput(main).value).toBe('Année avec voiture');
    expect(nameEmoji(main).textContent).toBe('🚙');
    expect(monthTotal({ main, month: 'Septembre' })).toBe('950,00 €');
    expect(updateButton(main).disabled).toBe(true);
  });

  it('demande confirmation avant de quitter une nouvelle simulation modifiée', async () => {
    start({ path: '/overview/new' });
    const main = await editor();
    await enterSalary({ main, digits: ['2', '5', '0', '0'] });
    await waitFor(() => {
      expect(salary(main)).toBe('2500,00 €');
    });

    fireEvent.click(within(main).getByRole('link', { name: '← Toutes les simulations' }));
    let modal = screen.getByRole('dialog', { name: 'Attention, vous allez perdre vos modifications' });
    expect(within(modal).getByText('Cette simulation n’est pas sauvegardée.')).toBeTruthy();
    fireEvent.click(within(modal).getByRole('button', { name: 'Rester' }));
    expect(window.location.pathname).toBe('/overview/new');
    expect(salary(main)).toBe('2500,00 €');

    fireEvent.click(within(main).getByRole('link', { name: '← Toutes les simulations' }));
    modal = screen.getByRole('dialog', { name: 'Attention, vous allez perdre vos modifications' });
    fireEvent.click(within(modal).getByRole('button', { name: 'Quitter sans enregistrer' }));
    expect(await listedNames()).toEqual(['Année avec voiture', 'Année tranquille']);
    expect(window.location.pathname).toBe('/overview');
  });

  it('demande confirmation sur un retour arrière depuis une simulation modifiée', async () => {
    start({ path: '/overview/with-car' });
    const main = await editor();
    fireEvent.input(nameInput(main), { target: { value: 'Autre nom' } });

    window.history.pushState(null, '', '/overview');
    window.dispatchEvent(new PopStateEvent('popstate'));

    const modal = screen.getByRole('dialog', { name: 'Attention, vous allez perdre vos modifications' });
    expect(within(modal).getByText('Les modifications faites depuis la dernière mise à jour ne sont pas enregistrées.')).toBeTruthy();
    expect(window.location.pathname).toBe('/overview/with-car');
    fireEvent.click(within(modal).getByRole('button', { name: 'Quitter sans enregistrer' }));
    expect(await listedNames()).toEqual(['Année avec voiture', 'Année tranquille']);
  });

  it('laisse partir sans confirmation quand rien n’a changé ou que tout est enregistré', async () => {
    start({ path: '/overview/with-car' });
    let main = await editor();
    fireEvent.click(within(main).getByRole('link', { name: '← Toutes les simulations' }));
    await listedNames();
    expect(screen.queryByRole('dialog', { name: 'Attention, vous allez perdre vos modifications' })).toBeNull();

    fireEvent.click(within(simulationList()).getAllByRole('link')[0]!);
    main = await editor();
    fireEvent.input(nameInput(main), { target: { value: 'Année avec voiture neuve' } });
    fireEvent.click(updateButton(main));
    await waitFor(() => {
      expect(screen.getByText('Simulation mise à jour')).toBeTruthy();
    });
    fireEvent.click(within(main).getByRole('link', { name: '← Toutes les simulations' }));
    expect(await listedNames()).toEqual(['Année avec voiture neuve', 'Année tranquille']);
    expect(screen.queryByRole('dialog', { name: 'Attention, vous allez perdre vos modifications' })).toBeNull();
  });

  it('fait demander confirmation au navigateur avant de fermer un onglet modifié', async () => {
    start({ path: '/overview/with-car' });
    const main = await editor();
    const untouched = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(untouched);
    expect(untouched.defaultPrevented).toBe(false);

    fireEvent.input(nameInput(main), { target: { value: 'Autre nom' } });
    const modified = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(true);
  });

  it('duplique une simulation avec son contenu', async () => {
    const { overviewSimulationService } = start();
    await listedNames();
    const trigger = within(simulationList()).getByRole('button', { name: 'Actions sur « Année avec voiture »' });
    chooseMenuAction(trigger.closest('buddj-actions-dropdown')!, 'Dupliquer');

    await waitFor(() => {
      expect(within(simulationList()).getAllByRole('link')).toHaveLength(3);
    });
    expect(await listedNames()).toEqual(['Année avec voiture (copie)', 'Année avec voiture', 'Année tranquille']);
    expect(screen.getByText('Simulation dupliquée')).toBeTruthy();
    const [copy, source] = overviewSimulationService.saved();
    expect(copy!.name).toBe('🚙 Année avec voiture (copie)');
    expect({ ...copy, id: source!.id, name: source!.name }).toEqual(source);

    fireEvent.click(within(simulationList()).getAllByRole('link')[0]!);
    const main = await editor();
    expect(monthTotal({ main, month: 'Septembre' })).toBe('950,00 €');
    expect(monthTotal({ main, month: 'Août' })).toBe('700,00 €');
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
