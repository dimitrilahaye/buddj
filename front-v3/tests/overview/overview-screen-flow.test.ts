/**
 * Nouvelle simulation de la vue d’ensemble : projection annuelle d’une copie du template par défaut et des sorties
 * annuelles, avec salaire, exclusions, montants et lignes ajoutées, via bootstrap + services in-memory.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/dom';
import { chooseMenuAction } from '../helpers/line-menu.js';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createTemplateServiceFromInMemory } from '../../src/adapters/template-service-from-in-memory.js';
import { createYearlyOutflowsServiceFromInMemory } from '../../src/adapters/yearly-outflows-service-from-in-memory.js';
import { createOverviewSimulationServiceFromInMemory } from '../../src/adapters/overview-simulation-service-from-in-memory.js';
import type { TemplateView } from '../../src/application/template/template-view.js';
import {
  createEmptyYearlyOutflowsView,
  type YearlyOutflowsView,
} from '../../src/application/yearly-outflows/yearly-outflows-view.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';
import { monthServiceEmpty } from '../helpers/month-service-empty.js';

function seedTemplate({ isDefault = true }: { isDefault?: boolean } = {}): TemplateView {
  return {
    id: 'tpl-perso',
    name: 'Perso',
    isDefault,
    month: '2026-01-01T00:00:00.000Z',
    startingBalance: 0,
    outflows: [{ id: 'loyer', label: '🏠 Loyer', amount: 700, isChecked: false, pendingFrom: null }],
    budgets: [{ id: 'hebdo', name: '🛒 Hebdo', initialBalance: 1200, pendingFrom: null }],
  };
}

function seedYearly(): YearlyOutflowsView {
  const view = createEmptyYearlyOutflowsView();
  view.months[11]!.outflows.push({ id: 'poubelles', month: 12, label: '🗑 Poubelles', amount: 70 });
  view.months[7]!.budgets.push({ id: 'vacances', month: 8, name: '🏖 Vacances', initialBalance: 200 });
  return view;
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

async function mountOverview({ templates = [seedTemplate()] }: { templates?: TemplateView[] } = {}): Promise<HTMLElement> {
  shellDocument();
  window.history.replaceState(null, '', '/overview/new');
  bootstrap({
    authService: createAuthServiceFromInMemory(true),
    monthService: monthServiceEmpty,
    templateService: createTemplateServiceFromInMemory({ templates, delayMs: 0 }),
    yearlyOutflowsService: createYearlyOutflowsServiceFromInMemory({ initial: seedYearly(), delayMs: 0 }),
    overviewSimulationService: createOverviewSimulationServiceFromInMemory(),
  });
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: "Vue d'ensemble", level: 1 })).toBeTruthy();
  });
  const main = screen.getByRole('heading', { name: "Vue d'ensemble", level: 1 }).closest('main') as HTMLElement;
  await waitFor(() => {
    expect(monthSection({ main, month: 'Décembre' })).toBeTruthy();
    expect((within(main).getByText('Chargement…') as HTMLElement).hidden).toBe(true);
  });
  return main;
}

function monthSection({ main, month }: { main: HTMLElement; month: string }): HTMLElement {
  return within(main).getByRole('group', { name: month });
}

function openMonth({ main, month }: { main: HTMLElement; month: string }): HTMLElement {
  const section = monthSection({ main, month }) as HTMLDetailsElement;
  section.open = true;
  return section;
}

function selectTab({ section, tab }: { section: HTMLElement; tab: 'Charges' | 'Budgets' }): HTMLElement {
  fireEvent.click(within(section).getByRole('tab', { name: tab }));
  return section;
}

function monthTotal({ main, month }: { main: HTMLElement; month: string }): string {
  return within(monthSection({ main, month })).getByRole('status', { name: `Total des sorties de ${month}` })
    .textContent!.trim();
}

function monthBalance({ main, month }: { main: HTMLElement; month: string }): HTMLElement {
  return within(monthSection({ main, month })).getByRole('status', { name: `Solde de ${month}` });
}

function annualBalance({ main }: { main: HTMLElement }): string {
  return within(main).getByRole('status', { name: 'Bilan annuel' }).textContent!.trim();
}

function exclusionCheckbox({ section, label }: { section: HTMLElement; label: string }): HTMLInputElement {
  return within(section).getByRole('checkbox', { name: `Exclure « ${label} » du mois` }) as HTMLInputElement;
}

function toggle(checkbox: HTMLInputElement): void {
  checkbox.checked = !checkbox.checked;
  fireEvent.change(checkbox);
}

function clickLineAction({ section, label, action }: { section: HTMLElement; label: string; action: string }): void {
  const trigger = within(section).getByRole('button', { name: `Actions sur « ${label} »` });
  chooseMenuAction(trigger.closest('buddj-actions-dropdown')!, action);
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

async function simulate({
  section,
  kind,
  label,
  digits,
  scope,
}: {
  section: HTMLElement;
  kind: 'charge' | 'budget';
  label: string;
  digits: string[];
  scope: 'Ce mois-ci' | 'Tous les mois';
}): Promise<void> {
  selectTab({ section, tab: kind === 'charge' ? 'Charges' : 'Budgets' });
  const [topAddButton] = within(section).getAllByRole('button', { name: kind === 'charge' ? 'Ajouter une charge' : 'Ajouter un budget' });
  fireEvent.click(topAddButton!);
  const drawer = screen.getByRole('dialog', { name: kind === 'charge' ? 'Ajouter une charge' : 'Ajouter un budget' });
  fireEvent.input(within(drawer).getByRole('textbox', { name: 'Libellé' }), { target: { value: label } });
  fireEvent.click(within(drawer).getByRole('radio', { name: scope }));
  fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
  await typeOnCalculator(digits);
  fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));
}

describe('vue d’ensemble, nouvelle simulation', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
  });

  it('est accessible depuis le menu, juste sous « Suivi des dépenses »', async () => {
    await mountOverview();
    const menu = screen.getByRole('dialog', { name: 'Menu', hidden: true });
    const links = within(menu).getAllByRole('link', { hidden: true }).map((a) => a.textContent?.trim());
    expect(links.indexOf("Vue d'ensemble")).toBe(links.indexOf('Suivi des dépenses') + 1);
    expect(within(menu).getByRole('link', { name: "Vue d'ensemble", hidden: true }).getAttribute('href')).toBe('/overview');
  });

  it('affiche les 12 mois de janvier à décembre avec leurs totaux', async () => {
    const main = await mountOverview();
    const months = within(main).getAllByRole('group').map((g) => g.getAttribute('aria-label'));
    expect(months).toEqual([
      'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
      'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
    ]);
    expect(monthTotal({ main, month: 'Janvier' })).toBe('1900,00 €');
    expect(monthTotal({ main, month: 'Août' })).toBe('2100,00 €');
    expect(monthTotal({ main, month: 'Décembre' })).toBe('1970,00 €');
    expect(monthBalance({ main, month: 'Janvier' }).textContent?.trim()).toBe('-1900,00 €');
  });

  it('range les charges et les budgets du mois dans deux onglets, entre template et annuels', async () => {
    const main = await mountOverview();
    const december = openMonth({ main, month: 'Décembre' });
    expect(within(december).getByRole('tab', { name: 'Charges' }).getAttribute('aria-selected')).toBe('true');
    expect(within(december).getByRole('heading', { name: 'Template « Perso »' })).toBeTruthy();
    expect(within(december).getByRole('heading', { name: 'Annuels' })).toBeTruthy();
    expect(exclusionCheckbox({ section: december, label: 'Loyer' })).toBeTruthy();
    expect(exclusionCheckbox({ section: december, label: 'Poubelles' })).toBeTruthy();
    expect(within(december).queryByRole('checkbox', { name: 'Exclure « Hebdo » du mois' })).toBeNull();
    expect(within(december).getAllByRole('button', { name: 'Ajouter une charge' })).toHaveLength(2);
    expect(within(december).queryByRole('button', { name: 'Ajouter un budget' })).toBeNull();

    selectTab({ section: december, tab: 'Budgets' });

    expect(within(december).getByRole('tab', { name: 'Budgets' }).getAttribute('aria-selected')).toBe('true');
    expect(exclusionCheckbox({ section: december, label: 'Hebdo' })).toBeTruthy();
    expect(within(december).queryByRole('checkbox', { name: 'Exclure « Loyer » du mois' })).toBeNull();
    expect(within(december).queryByRole('heading', { name: 'Annuels' })).toBeNull();
    expect(within(december).getAllByRole('button', { name: 'Ajouter un budget' })).toHaveLength(2);
  });

  it('garde l’onglet choisi de chaque mois quand les totaux changent', async () => {
    const main = await mountOverview();
    const august = selectTab({ section: openMonth({ main, month: 'Août' }), tab: 'Budgets' });
    toggle(exclusionCheckbox({ section: august, label: 'Vacances' }));
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Août' })).toBe('1900,00 €');
    });
    const augustAfter = monthSection({ main, month: 'Août' });
    expect(within(augustAfter).getByRole('tab', { name: 'Budgets' }).getAttribute('aria-selected')).toBe('true');
    expect(exclusionCheckbox({ section: augustAfter, label: 'Vacances' }).checked).toBe(true);
    const december = openMonth({ main, month: 'Décembre' });
    expect(within(december).getByRole('tab', { name: 'Charges' }).getAttribute('aria-selected')).toBe('true');
  });

  it('calcule soldes et bilan annuel à partir du salaire saisi', async () => {
    const main = await mountOverview();
    await enterSalary({ main, digits: ['2', '0', '0', '0'] });
    await waitFor(() => {
      expect(monthBalance({ main, month: 'Janvier' }).textContent?.trim()).toBe('+100,00 €');
    });
    expect(monthBalance({ main, month: 'Décembre' }).textContent?.trim()).toBe('+30,00 €');
    const august = monthBalance({ main, month: 'Août' });
    expect(august.textContent?.trim()).toBe('-100,00 €');
    expect(august.classList.contains('overview-balance--negative')).toBe(true);
    expect(annualBalance({ main })).toBe('+930,00 €');
  });

  it('exclut une ligne d’un seul mois', async () => {
    const main = await mountOverview();
    const december = openMonth({ main, month: 'Décembre' });
    toggle(exclusionCheckbox({ section: december, label: 'Loyer' }));
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Décembre' })).toBe('1270,00 €');
    });
    expect(monthTotal({ main, month: 'Janvier' })).toBe('1900,00 €');
    expect(exclusionCheckbox({ section: monthSection({ main, month: 'Décembre' }), label: 'Loyer' }).checked).toBe(true);
    expect(screen.getByRole('button', { name: 'Annuler les modifications' })).toBeTruthy();
  });

  it('exclut une ligne du template de tous les mois via le menu', async () => {
    const main = await mountOverview();
    const march = openMonth({ main, month: 'Mars' });
    clickLineAction({ section: march, label: 'Loyer', action: 'Exclure de tous les mois' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Janvier' })).toBe('1200,00 €');
    });
    expect(monthTotal({ main, month: 'Décembre' })).toBe('1270,00 €');
  });

  it('ne propose que la modification du montant sur une ligne annuelle', async () => {
    const main = await mountOverview();
    const december = openMonth({ main, month: 'Décembre' });
    const menu = within(december).getByRole('button', { name: 'Actions sur « Poubelles »' }).closest('buddj-actions-dropdown') as HTMLElement;
    expect(within(menu).getAllByRole('button', { hidden: true }).map((b) => b.textContent?.trim()).filter((t) => t !== '⋮')).toEqual([
      'Modifier le montant',
    ]);
  });

  it('modifie le montant d’une charge du template sur ce mois seulement', async () => {
    const main = await mountOverview();
    const september = openMonth({ main, month: 'Septembre' });
    clickLineAction({ section: september, label: 'Loyer', action: 'Modifier le montant' });
    const drawer = screen.getByRole('dialog', { name: 'Modifier le montant' });
    expect((within(drawer).getByRole('radio', { name: 'Ce mois-ci' }) as HTMLInputElement).checked).toBe(true);
    expect(within(drawer).queryByRole('checkbox', { name: 'Septembre' })).toBeTruthy();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
    await typeOnCalculator(['8', '5', '0']);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));

    await waitFor(() => {
      expect(monthTotal({ main, month: 'Septembre' })).toBe('2050,00 €');
    });
    expect(monthTotal({ main, month: 'Octobre' })).toBe('1900,00 €');
    expect(within(monthSection({ main, month: 'Septembre' })).getByText('Modifié')).toBeTruthy();
    expect(within(monthSection({ main, month: 'Octobre' })).queryByText('Modifié')).toBeNull();
  });

  it('modifie le montant sur les mois choisis puis partout', async () => {
    const main = await mountOverview();
    clickLineAction({ section: openMonth({ main, month: 'Septembre' }), label: 'Loyer', action: 'Modifier le montant' });
    let drawer = screen.getByRole('dialog', { name: 'Modifier le montant' });
    fireEvent.click(within(drawer).getByRole('checkbox', { name: 'Octobre' }));
    fireEvent.click(within(drawer).getByRole('checkbox', { name: 'Novembre' }));
    fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
    await typeOnCalculator(['8', '5', '0']);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Novembre' })).toBe('2050,00 €');
    });
    expect(monthTotal({ main, month: 'Août' })).toBe('2100,00 €');
    expect(monthTotal({ main, month: 'Décembre' })).toBe('1970,00 €');

    clickLineAction({ section: openMonth({ main, month: 'Janvier' }), label: 'Loyer', action: 'Modifier le montant' });
    drawer = screen.getByRole('dialog', { name: 'Modifier le montant' });
    fireEvent.click(within(drawer).getByRole('radio', { name: 'Modifier partout' }));
    expect((within(drawer).getByRole('checkbox', { name: 'Septembre' }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
    await typeOnCalculator(['8', '2', '0']);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Janvier' })).toBe('2020,00 €');
    });
    expect(monthTotal({ main, month: 'Septembre' })).toBe('2020,00 €');
    expect(within(monthSection({ main, month: 'Septembre' })).queryByText('Modifié')).toBeNull();
  });

  it('modifie le montant d’une ligne annuelle sans choix de mois', async () => {
    const main = await mountOverview();
    clickLineAction({ section: openMonth({ main, month: 'Décembre' }), label: 'Poubelles', action: 'Modifier le montant' });
    const drawer = screen.getByRole('dialog', { name: 'Modifier le montant' });
    expect(within(drawer).queryByRole('radio')).toBeNull();
    expect(within(drawer).queryByRole('checkbox')).toBeNull();
    fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
    await typeOnCalculator(['9', '0']);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Décembre' })).toBe('1990,00 €');
    });
  });

  it('propose le bouton d’ajout en haut et en bas de la liste', async () => {
    const main = await mountOverview();
    const december = openMonth({ main, month: 'Décembre' });
    const panel = within(december).getByRole('tabpanel');
    const buttons = within(panel).getAllByRole('button', { name: 'Ajouter une charge' });
    const rows = within(panel).getAllByRole('checkbox');
    expect(buttons).toHaveLength(2);
    expect(buttons[0]!.compareDocumentPosition(rows[0]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(buttons[1]!.compareDocumentPosition(rows[rows.length - 1]!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  });

  it('ajoute une charge sur un seul mois', async () => {
    const main = await mountOverview();
    const may = openMonth({ main, month: 'Mai' });
    await simulate({ section: may, kind: 'charge', label: 'Cadeau', digits: ['8', '0'], scope: 'Ce mois-ci' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Mai' })).toBe('1980,00 €');
    });
    expect(monthTotal({ main, month: 'Juin' })).toBe('1900,00 €');
    const maySection = monthSection({ main, month: 'Mai' });
    expect(within(maySection).getByRole('heading', { name: 'Lignes ajoutées' })).toBeTruthy();
    expect(exclusionCheckbox({ section: maySection, label: 'Cadeau' })).toBeTruthy();
  });

  it('ajoute une charge sur les mois choisis dans la portée', async () => {
    const main = await mountOverview();
    const may = openMonth({ main, month: 'Mai' });
    const [addButton] = within(may).getAllByRole('button', { name: 'Ajouter une charge' });
    fireEvent.click(addButton!);
    const drawer = screen.getByRole('dialog', { name: 'Ajouter une charge' });
    const monthChip = (name: string) => within(drawer).getByRole('checkbox', { name }) as HTMLInputElement;
    const preset = (name: string) => within(drawer).getByRole('radio', { name }) as HTMLInputElement;

    expect(monthChip('Mai').checked).toBe(true);
    expect(monthChip('Janvier').checked).toBe(false);
    expect(preset('Ce mois-ci').checked).toBe(true);

    fireEvent.click(monthChip('Janvier'));
    fireEvent.click(monthChip('Mars'));
    expect(preset('Ce mois-ci').checked).toBe(false);
    expect(preset('Tous les mois').checked).toBe(false);

    fireEvent.click(preset('Tous les mois'));
    expect(monthChip('Février').checked).toBe(true);
    fireEvent.click(preset('Ce mois-ci'));
    expect(monthChip('Février').checked).toBe(false);
    expect(monthChip('Janvier').checked).toBe(false);
    fireEvent.click(monthChip('Janvier'));
    fireEvent.click(monthChip('Mars'));

    fireEvent.input(within(drawer).getByRole('textbox', { name: 'Libellé' }), { target: { value: 'Stage' } });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
    await typeOnCalculator(['5', '0']);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));

    await waitFor(() => {
      expect(monthTotal({ main, month: 'Janvier' })).toBe('1950,00 €');
    });
    expect(monthTotal({ main, month: 'Février' })).toBe('1900,00 €');
    expect(monthTotal({ main, month: 'Mars' })).toBe('1950,00 €');
    expect(monthTotal({ main, month: 'Mai' })).toBe('1950,00 €');
    expect(within(monthSection({ main, month: 'Mai' })).getByText('3 mois')).toBeTruthy();
  });

  it('refuse une ligne ajoutée sans aucun mois choisi', async () => {
    const main = await mountOverview();
    const may = openMonth({ main, month: 'Mai' });
    const [addButton] = within(may).getAllByRole('button', { name: 'Ajouter une charge' });
    fireEvent.click(addButton!);
    const drawer = screen.getByRole('dialog', { name: 'Ajouter une charge' });
    fireEvent.click(within(drawer).getByRole('checkbox', { name: 'Mai' }));
    fireEvent.input(within(drawer).getByRole('textbox', { name: 'Libellé' }), { target: { value: 'Stage' } });
    fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
    await typeOnCalculator(['5', '0']);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));

    expect(screen.getByText('Choisissez au moins un mois')).toBeTruthy();
    expect(monthTotal({ main, month: 'Mai' })).toBe('1900,00 €');
  });

  it('ajoute un budget sur tous les mois puis l’exclut d’un mois et le retire', async () => {
    const main = await mountOverview();
    const may = openMonth({ main, month: 'Mai' });
    await simulate({ section: may, kind: 'budget', label: 'Sport', digits: ['3', '0'], scope: 'Tous les mois' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Janvier' })).toBe('1930,00 €');
    });
    expect(monthTotal({ main, month: 'Décembre' })).toBe('2000,00 €');
    const july = selectTab({ section: openMonth({ main, month: 'Juillet' }), tab: 'Budgets' });
    expect(within(july).getByText('Tous les mois')).toBeTruthy();

    toggle(exclusionCheckbox({ section: july, label: 'Sport' }));
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Juillet' })).toBe('1900,00 €');
    });
    expect(monthTotal({ main, month: 'Juin' })).toBe('1930,00 €');

    const june = selectTab({ section: openMonth({ main, month: 'Juin' }), tab: 'Budgets' });
    clickLineAction({ section: june, label: 'Sport', action: 'Retirer de ce mois' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Juin' })).toBe('1900,00 €');
    });
    expect(monthTotal({ main, month: 'Mai' })).toBe('1930,00 €');
    expect(within(monthSection({ main, month: 'Mai' })).getByText('11 mois')).toBeTruthy();

    clickLineAction({ section: monthSection({ main, month: 'Mai' }), label: 'Sport', action: 'Retirer de tous les mois' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Mai' })).toBe('1900,00 €');
    });
    expect(monthTotal({ main, month: 'Juillet' })).toBe('1900,00 €');
    expect(monthTotal({ main, month: 'Janvier' })).toBe('1900,00 €');
    expect(within(monthSection({ main, month: 'Juin' })).queryByRole('heading', { name: 'Lignes ajoutées' })).toBeNull();
  });

  it('exclut une ligne ajoutée sur plusieurs mois de tous ses mois via le menu', async () => {
    const main = await mountOverview();
    await simulate({ section: openMonth({ main, month: 'Mai' }), kind: 'charge', label: 'StreamFlix', digits: ['1', '0'], scope: 'Tous les mois' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Janvier' })).toBe('1910,00 €');
    });
    clickLineAction({ section: monthSection({ main, month: 'Mai' }), label: 'StreamFlix', action: 'Exclure de tous les mois' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Janvier' })).toBe('1900,00 €');
    });
    expect(monthTotal({ main, month: 'Décembre' })).toBe('1970,00 €');
    const july = openMonth({ main, month: 'Juillet' });
    expect(exclusionCheckbox({ section: july, label: 'StreamFlix' }).checked).toBe(true);
    expect(within(july).getByText('Tous les mois')).toBeTruthy();
  });

  it('ne propose qu’un simple « Retirer » sur une ligne ajoutée d’un seul mois', async () => {
    const main = await mountOverview();
    await simulate({ section: openMonth({ main, month: 'Mai' }), kind: 'charge', label: 'Cadeau', digits: ['8', '0'], scope: 'Ce mois-ci' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Mai' })).toBe('1980,00 €');
    });
    const may = monthSection({ main, month: 'Mai' });
    const menu = within(may).getByRole('button', { name: 'Actions sur « Cadeau »' }).closest('buddj-actions-dropdown') as HTMLElement;
    expect(within(menu).queryByRole('button', { name: 'Retirer de tous les mois' })).toBeNull();
    expect(within(menu).queryByRole('button', { name: 'Exclure de tous les mois' })).toBeNull();
    clickLineAction({ section: may, label: 'Cadeau', action: 'Retirer' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Mai' })).toBe('1900,00 €');
    });
  });

  it('annule les modifications et revient à la copie de départ', async () => {
    const main = await mountOverview();
    await enterSalary({ main, digits: ['2', '0', '0', '0'] });
    const december = openMonth({ main, month: 'Décembre' });
    toggle(exclusionCheckbox({ section: december, label: 'Loyer' }));
    await simulate({ section: monthSection({ main, month: 'Décembre' }), kind: 'budget', label: 'Sport', digits: ['3', '0'], scope: 'Tous les mois' });
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Décembre' })).toBe('1300,00 €');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Annuler les modifications' }));

    await waitFor(() => {
      expect(monthTotal({ main, month: 'Décembre' })).toBe('1970,00 €');
    });
    expect(monthBalance({ main, month: 'Décembre' }).textContent?.trim()).toBe('-1970,00 €');
    const decemberAfter = selectTab({ section: monthSection({ main, month: 'Décembre' }), tab: 'Charges' });
    expect(exclusionCheckbox({ section: decemberAfter, label: 'Loyer' }).checked).toBe(false);
    expect(screen.queryByRole('button', { name: 'Annuler les modifications' })).toBeNull();
  });

  it('repart d’une copie neuve en revenant sur une nouvelle simulation', async () => {
    const main = await mountOverview();
    await enterSalary({ main, digits: ['2', '0', '0', '0'] });
    toggle(exclusionCheckbox({ section: openMonth({ main, month: 'Décembre' }), label: 'Loyer' }));
    await waitFor(() => {
      expect(monthTotal({ main, month: 'Décembre' })).toBe('1270,00 €');
    });

    window.history.pushState(null, '', '/templates');
    window.dispatchEvent(new PopStateEvent('popstate'));
    const modal = screen.getByRole('dialog', { name: 'Attention, vous allez perdre vos modifications' });
    fireEvent.click(within(modal).getByRole('button', { name: 'Quitter sans enregistrer' }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/templates');
    });
    window.history.pushState(null, '', '/overview/new');
    window.dispatchEvent(new PopStateEvent('popstate'));

    await waitFor(() => {
      const fresh = screen.getByRole('heading', { name: "Vue d'ensemble", level: 1 }).closest('main') as HTMLElement;
      expect(monthTotal({ main: fresh, month: 'Décembre' })).toBe('1970,00 €');
      expect(monthBalance({ main: fresh, month: 'Décembre' }).textContent?.trim()).toBe('-1970,00 €');
    });
  });

  it('cache la frise des soldes par défaut, même en dépliant tous les mois', async () => {
    const main = await mountOverview();
    expect(within(main).queryByRole('navigation', { name: 'Soldes par mois' })).toBeNull();
    fireEvent.click(within(main).getByRole('button', { name: 'Déplier tout' }));
    expect((monthSection({ main, month: 'Janvier' }) as HTMLDetailsElement).open).toBe(true);
    expect(within(main).queryByRole('navigation', { name: 'Soldes par mois' })).toBeNull();
  });

  it('affiche puis masque la frise des soldes', async () => {
    const main = await mountOverview();
    const toggle = within(main).getByRole('button', { name: 'Afficher les soldes par mois' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(within(main).getByRole('navigation', { name: 'Soldes par mois' })).toBeTruthy();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    await enterSalary({ main, digits: ['2', '0', '0', '0'] });
    await waitFor(() => {
      expect(monthBalance({ main, month: 'Janvier' }).textContent?.trim()).toBe('+100,00 €');
    });
    expect(within(main).getByRole('navigation', { name: 'Soldes par mois' })).toBeTruthy();
    fireEvent.click(within(main).getByRole('button', { name: 'Masquer les soldes par mois' }));
    expect(within(main).queryByRole('navigation', { name: 'Soldes par mois' })).toBeNull();
  });

  it('ouvre le mois touché dans la frise', async () => {
    const main = await mountOverview();
    fireEvent.click(within(main).getByRole('button', { name: 'Afficher les soldes par mois' }));
    const strip = within(main).getByRole('navigation', { name: 'Soldes par mois' });
    fireEvent.click(within(strip).getByRole('button', { name: /^Décembre/ }));
    expect((monthSection({ main, month: 'Décembre' }) as HTMLDetailsElement).open).toBe(true);
  });

  it('invite à définir un template par défaut quand il n’y en a pas', async () => {
    const main = await mountOverview({ templates: [seedTemplate({ isDefault: false })] });
    expect(within(main).getByRole('link', { name: 'Définir un template par défaut' }).getAttribute('href')).toBe('/templates');
    expect(monthTotal({ main, month: 'Décembre' })).toBe('70,00 €');
    const december = openMonth({ main, month: 'Décembre' });
    expect(within(december).queryByRole('heading', { name: /^Template/ })).toBeNull();
  });

  it('redirige vers / quand non authentifié', async () => {
    document.body.innerHTML = '<main id="screen-outlet" role="main"></main>';
    bootstrap({ authService: createAuthServiceFromInMemory(false), monthService: monthServiceEmpty });
    await new Promise((r) => setTimeout(r, 150));

    const replaceStateSpy = vi.spyOn(window.history, 'replaceState');
    window.history.replaceState(null, '', '/overview/new');
    replaceStateSpy.mockClear();
    window.dispatchEvent(new PopStateEvent('popstate'));
    await new Promise((r) => setTimeout(r, 50));

    expect(replaceStateSpy).toHaveBeenCalledWith(null, '', '/');
  });
});
