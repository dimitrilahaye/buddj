import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { screen, waitFor, fireEvent, within } from '@testing-library/dom';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createMonthServiceFromInMemory } from '../../src/adapters/month-service-from-in-memory.js';
import {
  createLabelSuggestionServiceFromInMemory,
  type InMemoryLabelSuggestionService,
} from '../../src/adapters/label-suggestion-service-from-in-memory.js';
import type { LabelSuggestion } from '../../src/application/label-suggestion/label-suggestion-types.js';
import type { MonthView } from '../../src/application/month/month-view.js';
import type { MonthService } from '../../src/application/month/month-service.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';

const MONTH_ID = '52bd55a5-9fb6-4f49-a56e-9a965985cf2e';
const WEEK_ID = '3157ec1f-2ecc-4789-af7c-3926b71f7933';

const COURSES: LabelSuggestion = { emoji: '🛒', text: 'Courses' };
const COURSES_APPLE: LabelSuggestion = { emoji: '🍎', text: 'Courses' };
const COURSIER: LabelSuggestion = { emoji: null, text: 'Coursier' };
const COUSSIN: LabelSuggestion = { emoji: '🛋️', text: 'Coussin' };

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-confirm-modal id="delete-confirm-modal"></buddj-confirm-modal>
    <buddj-summary-bar balance-value="0" date="" projected-balance="0"></buddj-summary-bar>
    <buddj-calculator-drawer id="calculator-drawer"></buddj-calculator-drawer>
    <buddj-emoji-picker-drawer id="emoji-picker-drawer"></buddj-emoji-picker-drawer>
    <buddj-charge-add-drawer id="charge-add-drawer"></buddj-charge-add-drawer>
    <buddj-expense-add-drawer id="expense-add-drawer"></buddj-expense-add-drawer>
    <main id="screen-outlet" role="main"></main>
  `;
}

function months(): MonthView[] {
  return [
    {
      id: MONTH_ID,
      isoDate: '2026-12-01T00:00:00.000Z',
      displayLabel: 'Décembre 2026',
      currentBalance: 4000,
      projectedBalance: 3000,
      chargeGroups: [{ title: 'Charges de Décembre 2026', showAdd: true, charges: [] }],
      budgetGroups: [
        {
          title: 'Budgets de Décembre 2026',
          showAdd: true,
          budgets: [{ name: 'Semaine 1', icon: '💰', allocated: 200, weeklyBudgetId: WEEK_ID, expenses: [] }],
        },
      ],
    },
  ];
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function start({
  labelSuggestionService,
  monthService = createMonthServiceFromInMemory({ months: months() }),
}: {
  labelSuggestionService: InMemoryLabelSuggestionService;
  monthService?: MonthService;
}): void {
  shellDocument();
  bootstrap({ authService: createAuthServiceFromInMemory(true), monthService, labelSuggestionService });
}

async function openChargeDrawer(labelSuggestionService: InMemoryLabelSuggestionService): Promise<HTMLElement> {
  start({ labelSuggestionService });
  await screen.findByRole('heading', { name: 'Mes budgets', level: 1 });
  const goOutflows = document.createElement('a');
  goOutflows.setAttribute('href', `/outflows/${MONTH_ID}`);
  document.body.appendChild(goOutflows);
  fireEvent.click(goOutflows);
  await screen.findByRole('heading', { name: 'Charges récurrentes', level: 1 });
  fireEvent.click(screen.getByRole('button', { name: 'Ajouter une charge récurrente' }));
  return screen.getByRole('dialog', { name: 'Ajouter une charge' });
}

async function openExpenseDrawer(
  labelSuggestionService: InMemoryLabelSuggestionService,
  monthService?: MonthService,
): Promise<HTMLElement> {
  start({ labelSuggestionService, monthService });
  await screen.findByRole('heading', { name: 'Mes budgets', level: 1 });
  const heading = screen.getByRole('heading', { name: 'Semaine 1', level: 2 });
  const card = heading.closest('buddj-budget-card') as HTMLElement;
  fireEvent.click(heading.closest('summary')!);
  fireEvent.click(within(card).getByRole('button', { name: 'Ajouter une dépense dans ce budget' }));
  return screen.getByRole('dialog', { name: 'Ajouter une dépense' });
}

function labelInput(drawer: HTMLElement): HTMLInputElement {
  return drawer.querySelector('[data-charge-add-label], [data-expense-add-label]') as HTMLInputElement;
}

function emojiButton(drawer: HTMLElement): HTMLElement {
  return within(drawer).getByRole('button', { name: 'Choisir un emoji' });
}

function type(drawer: HTMLElement, value: string): void {
  fireEvent.input(labelInput(drawer), { target: { value } });
}

function suggestionList(): HTMLElement | null {
  return screen.queryByRole('listbox', { name: 'Suggestions de libellés' });
}

function suggestionNames(): string[] {
  const list = suggestionList();
  if (!list) return [];
  return within(list)
    .getAllByRole('option')
    .map((option) => option.textContent?.replace(/\s+/g, ' ').trim() ?? '');
}

async function waitForSuggestions(expected: string[]): Promise<void> {
  await waitFor(() => expect(suggestionNames()).toEqual(expected));
}

function chooseEmojiByHand(drawer: HTMLElement, emoji: string): void {
  fireEvent.click(emojiButton(drawer));
  const picker = screen.getByRole('dialog', { name: 'Choisir un emoji' });
  fireEvent.click(within(picker).getByRole('button', { name: `Choisir ${emoji}` }));
}

describe('autocomplétion du libellé des charges et des dépenses', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('sugg-front-01 au 3e caractère, la recherche part tout de suite et propose émoji et texte', async () => {
    const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSES, COURSIER] });
    const drawer = await openChargeDrawer(service);

    type(drawer, 'Co');
    expect(service.calls).toEqual([]);

    type(drawer, 'Cou');
    expect(service.calls).toEqual(['Cou']);
    await waitForSuggestions(['🛒 Courses', 'Coursier']);
  });

  it('sugg-front-02 en continuant à taper, une seule recherche part, 300 ms après la dernière frappe', async () => {
    const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSES] });
    const drawer = await openChargeDrawer(service);

    type(drawer, 'Cou');
    type(drawer, 'Cour');
    await wait(100);
    type(drawer, 'Cours');
    await wait(200);
    expect(service.calls).toEqual(['Cou']);

    await wait(150);
    expect(service.calls).toEqual(['Cou', 'Cours']);
  });

  it('sugg-front-03 une réponse périmée n’écrase pas la plus récente', async () => {
    const service = createLabelSuggestionServiceFromInMemory({
      suggestionsFor: (query) => (query === 'Cou' ? [COURSES] : [COUSSIN]),
      delayMsFor: (query) => (query === 'Cou' ? 600 : 0),
    });
    const drawer = await openChargeDrawer(service);

    type(drawer, 'Cou');
    type(drawer, 'Cous');
    await waitForSuggestions(['🛋️ Coussin']);

    await wait(500);
    expect(suggestionNames()).toEqual(['🛋️ Coussin']);
  });

  it('sugg-front-04 sous 3 caractères, la liste se ferme, et la recherche repart tout de suite au 3e', async () => {
    const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSES] });
    const drawer = await openChargeDrawer(service);
    type(drawer, 'Cou');
    await waitForSuggestions(['🛒 Courses']);

    type(drawer, 'Co');
    expect(suggestionList()).toBeNull();

    type(drawer, 'Cou');
    expect(service.calls).toEqual(['Cou', 'Cou']);
  });

  it('sugg-front-05 choisir une suggestion remplit libellé et émoji, ferme la liste et laisse vérifier le drawer', async () => {
    const created: unknown[] = [];
    const inner = createMonthServiceFromInMemory({ months: months() });
    const monthService: MonthService = {
      ...inner,
      async createExpense(input) {
        created.push(input);
        return inner.createExpense(input);
      },
    };
    const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSES, COURSES_APPLE] });
    const drawer = await openExpenseDrawer(service, monthService);
    const amountBefore = within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }).textContent;
    const dateButton = within(drawer).getByRole('button', { name: /^Date :/ });
    const dateBefore = dateButton.textContent;
    labelInput(drawer).focus();
    type(drawer, 'cou');
    await waitForSuggestions(['🛒 Courses', '🍎 Courses']);

    fireEvent.click(screen.getByRole('option', { name: '🍎 Courses' }));

    expect(labelInput(drawer).value).toBe('Courses');
    expect(emojiButton(drawer).textContent).toBe('🍎');
    expect(suggestionList()).toBeNull();
    expect(document.activeElement).not.toBe(labelInput(drawer));
    expect(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }).textContent).toBe(amountBefore);
    expect(dateButton.textContent).toBe(dateBefore);

    fireEvent.click(within(drawer).getByRole('button', { name: 'Montant (ouvrir la calculatrice)' }));
    const calc = document.getElementById('calculator-drawer')!;
    fireEvent.click(calc.querySelector('[data-action="clear"]')!);
    fireEvent.click(calc.querySelector('[data-digit="4"]')!);
    fireEvent.click(Array.from(calc.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Valider')!);
    fireEvent.click(within(drawer).getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(created[0]).toMatchObject({ label: '🍎 Courses', amount: 4 });
  });

  it('sugg-front-06 l’émoji de la suggestion remplace celui choisi à la main', async () => {
    const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSES] });
    const drawer = await openChargeDrawer(service);
    chooseEmojiByHand(drawer, '🎁');
    expect(emojiButton(drawer).textContent).toBe('🎁');

    type(drawer, 'Cou');
    await waitForSuggestions(['🛒 Courses']);
    fireEvent.click(screen.getByRole('option', { name: '🛒 Courses' }));

    expect(emojiButton(drawer).textContent).toBe('🛒');
  });

  it('sugg-front-07 une suggestion sans émoji garde l’émoji en place', async () => {
    const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSIER] });
    const drawer = await openChargeDrawer(service);
    chooseEmojiByHand(drawer, '🎁');

    type(drawer, 'Cou');
    await waitForSuggestions(['Coursier']);
    fireEvent.click(screen.getByRole('option', { name: 'Coursier' }));

    expect(labelInput(drawer).value).toBe('Coursier');
    expect(emojiButton(drawer).textContent).toBe('🎁');
  });

  it('sugg-front-08 au clavier : flèches pour parcourir, Entrée pour choisir, Échap pour fermer', async () => {
    const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSES, COUSSIN] });
    const drawer = await openChargeDrawer(service);
    const input = labelInput(drawer);
    type(drawer, 'Cou');
    await waitForSuggestions(['🛒 Courses', '🛋️ Coussin']);
    const selected = (): string | undefined =>
      screen.queryByRole('option', { selected: true })?.textContent?.replace(/\s+/g, ' ').trim();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(selected()).toBe('🛒 Courses');
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(selected()).toBe('🛋️ Coussin');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(input.value).toBe('Coussin');
    expect(emojiButton(drawer).textContent).toBe('🛋️');
    expect(suggestionList()).toBeNull();

    type(drawer, 'Cou');
    await waitForSuggestions(['🛒 Courses', '🛋️ Coussin']);
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(suggestionList()).toBeNull();
    expect(input.value).toBe('Cou');
  });

  describe('sugg-front-09 une liste qui déborderait en bas s’ouvre vers le haut, sans dépasser en haut', () => {
    afterEach(() => {
      vi.restoreAllMocks();
      vi.unstubAllGlobals();
    });

    async function openListWith({ inputTop, viewportHeight }: { inputTop: number; viewportHeight: number }) {
      const service = createLabelSuggestionServiceFromInMemory({ suggestionsFor: () => [COURSES, COUSSIN] });
      const drawer = await openChargeDrawer(service);
      vi.stubGlobal('visualViewport', { offsetTop: 0, height: viewportHeight, addEventListener() {}, removeEventListener() {} });
      vi.spyOn(labelInput(drawer), 'getBoundingClientRect').mockReturnValue(
        DOMRect.fromRect({ x: 0, y: inputTop, width: 300, height: 44 }),
      );
      vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(200);
      type(drawer, 'Cou');
      await waitForSuggestions(['🛒 Courses', '🛋️ Coussin']);
      return suggestionList()!;
    }

    it('sugg-front-09 assez de place en dessous : la liste s’ouvre sous le champ', async () => {
      const list = await openListWith({ inputTop: 100, viewportHeight: 700 });

      expect(list.classList.contains('label-suggestions--above')).toBe(false);
    });

    it('sugg-front-09 pas assez de place en dessous : la liste s’ouvre au-dessus, bornée à la place disponible', async () => {
      const list = await openListWith({ inputTop: 560, viewportHeight: 700 });

      expect(list.classList.contains('label-suggestions--above')).toBe(true);
      expect(list.style.getPropertyValue('--label-suggestions-max-height')).toBe('546px');
    });
  });
});
