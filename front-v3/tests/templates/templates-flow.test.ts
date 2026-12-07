import { describe, it, expect, beforeEach } from 'vitest';
import { screen, waitFor, fireEvent, within } from '@testing-library/dom';
import { createAuthServiceFromInMemory } from '../../src/adapters/auth-service-from-in-memory.js';
import { createMonthServiceFromInMemory } from '../../src/adapters/month-service-from-in-memory.js';
import { createTemplateServiceFromInMemory } from '../../src/adapters/template-service-from-in-memory.js';
import type { TemplateView } from '../../src/application/template/template-view.js';
import { formatEuros, parseEurosToNumber } from '../../src/shared/goal.js';
import '../../src/register-components.js';
import { bootstrap } from '../../src/bootstrap.js';
import { chooseMenuAction, clickLineMenuAction, fillLineDrawer } from '../helpers/line-menu.js';

const TEMPLATE_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const OUTFLOW_ID = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const BUDGET_ID = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

function shellDocument(): void {
  document.body.innerHTML = `
    <buddj-toast></buddj-toast>
    <buddj-confirm-modal id="delete-confirm-modal"></buddj-confirm-modal>
    <buddj-emoji-picker-drawer id="emoji-picker-drawer"></buddj-emoji-picker-drawer>
    <buddj-budget-edit-drawer id="budget-edit-drawer"></buddj-budget-edit-drawer>
    <buddj-calculator-drawer id="calculator-drawer"></buddj-calculator-drawer>
    <buddj-charge-add-drawer id="charge-add-drawer"></buddj-charge-add-drawer>
    <buddj-budget-add-drawer id="budget-add-drawer"></buddj-budget-add-drawer>
    <main id="screen-outlet" role="main"></main>
  `;
}

function seedTemplate(): TemplateView {
  return {
    id: TEMPLATE_ID,
    name: '📆 Modèle test',
    isDefault: false,
    month: '2026-01-01T00:00:00.000Z',
    startingBalance: 0,
    outflows: [{ id: OUTFLOW_ID, label: 'Loyer', amount: 100, isChecked: false, pendingFrom: null }],
    budgets: [{ id: BUDGET_ID, name: 'Courses', initialBalance: 50, pendingFrom: null }],
  };
}

function bootstrapTemplates(path: string): void {
  window.history.replaceState(null, '', path);
  bootstrap({
    authService: createAuthServiceFromInMemory(true),
    monthService: createMonthServiceFromInMemory({ months: [], delayMs: 0 }),
    templateService: createTemplateServiceFromInMemory({ templates: [seedTemplate()], delayMs: 0 }),
  });
}

/** Total affiché dans l’en-tête détail template (somme charges + budgets). */
function readProjectedTotalEuros(): number {
  const el = document.querySelector('[data-new-month-projected]');
  expect(el).toBeTruthy();
  return parseEurosToNumber(el!.textContent ?? '');
}

function expectProjectedEuros(expected: number): void {
  expect(readProjectedTotalEuros()).toBeCloseTo(expected, 5);
}

describe('écran templates (API in-memory)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('affiche la liste des templates', async () => {
    shellDocument();
    bootstrapTemplates('/templates');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Gérer les templates', level: 1 })).toBeTruthy();
      const link = document.querySelector(`a[data-template-id="${TEMPLATE_ID}"]`);
      expect(link).toBeTruthy();
      const line = link?.querySelector('buddj-line-item');
      expect(line?.getAttribute('label')).toBe('Modèle test');
    });
  });

  it('tpl-01 : encode l’id du template dans le lien plutôt que de l’échapper pour un attribut', async () => {
    shellDocument();
    window.history.replaceState(null, '', '/templates');
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [], delayMs: 0 }),
      templateService: createTemplateServiceFromInMemory({
        templates: [{ ...seedTemplate(), id: 'a&b c' }],
        delayMs: 0,
      }),
    });

    await waitFor(() => {
      const link = document.querySelector<HTMLAnchorElement>('a[data-template-id="a&b c"]');
      expect(link).toBeTruthy();
      expect(link!.getAttribute('href')).toBe('/templates/a%26b%20c');
    });
  });

  it('affiche les templates par ordre alphabétique', async () => {
    shellDocument();
    window.history.replaceState(null, '', '/templates');
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [], delayMs: 0 }),
      templateService: createTemplateServiceFromInMemory({
        templates: [
          { ...seedTemplate(), id: 'id-z', name: '🌴 Vacances' },
          { ...seedTemplate(), id: 'id-a', name: 'Automne' },
        ],
        delayMs: 0,
      }),
    });

    await waitFor(() => {
      const ids = [...document.querySelectorAll('a[data-template-id]')].map((a) => a.getAttribute('data-template-id'));
      expect(ids).toEqual(['id-a', 'id-z']);
    });
  });

  it('crée un template et ouvre son détail avec le nom provisoire', async () => {
    shellDocument();
    bootstrapTemplates('/templates');

    const createBtn = await screen.findByRole('button', { name: '+ Créer un template' });
    fireEvent.click(createBtn);

    await waitFor(() => {
      expect(window.location.pathname).toMatch(/^\/templates\/[0-9a-f-]+$/);
      expect(window.location.pathname).not.toBe(`/templates/${TEMPLATE_ID}`);
      expect(screen.getByRole('heading', { name: 'Nouveau template', level: 1 })).toBeTruthy();
    });
  });

  it('explique les templates et invite à en définir un par défaut', async () => {
    shellDocument();
    bootstrapTemplates('/templates');

    await waitFor(() => {
      expect(document.querySelector('a[data-template-id]')).toBeTruthy();
    });
    const explainer = screen.getByRole('note', { name: 'À quoi servent les templates' });
    expect(explainer.textContent).toContain('reviennent chaque mois');
    expect(screen.getByRole('note', { name: 'Aucun template par défaut' })).toBeTruthy();
  });

  it('n’invite pas à définir un template par défaut quand il y en a un', async () => {
    shellDocument();
    window.history.replaceState(null, '', '/templates');
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [], delayMs: 0 }),
      templateService: createTemplateServiceFromInMemory({
        templates: [{ ...seedTemplate(), isDefault: true }],
        delayMs: 0,
      }),
    });

    await waitFor(() => {
      expect(document.querySelector('a[data-template-id]')).toBeTruthy();
    });
    expect(screen.queryByRole('note', { name: 'Aucun template par défaut' })).toBeNull();
  });

  function listItemMenu(templateId: string): Element {
    const menu = document.querySelector(`a[data-template-id="${templateId}"] buddj-actions-dropdown`);
    if (!menu) throw new Error(`Menu introuvable pour ${templateId}`);
    return menu;
  }

  it('duplique un template depuis la liste sans quitter la liste', async () => {
    shellDocument();
    bootstrapTemplates('/templates');
    await waitFor(() => {
      expect(document.querySelector(`a[data-template-id="${TEMPLATE_ID}"]`)).toBeTruthy();
    });

    chooseMenuAction(listItemMenu(TEMPLATE_ID), 'Dupliquer');

    await waitFor(() => {
      const labels = [...document.querySelectorAll('a[data-template-id] buddj-line-item')].map((l) =>
        l.getAttribute('label'),
      );
      expect(labels).toEqual(['Modèle test', 'Modèle test (copie)']);
    });
    expect(window.location.pathname).toBe('/templates');
  });

  it('supprime un template depuis la liste après confirmation', async () => {
    shellDocument();
    bootstrapTemplates('/templates');
    await waitFor(() => {
      expect(document.querySelector(`a[data-template-id="${TEMPLATE_ID}"]`)).toBeTruthy();
    });

    chooseMenuAction(listItemMenu(TEMPLATE_ID), 'Supprimer');
    const dialog = await screen.findByRole('dialog', { name: 'Supprimer le template « 📆 Modèle test » ?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => {
      expect(document.querySelector(`a[data-template-id="${TEMPLATE_ID}"]`)).toBeNull();
    });
    expect(window.location.pathname).toBe('/templates');
  });

  it('prévient depuis la liste quand on supprime le template par défaut', async () => {
    shellDocument();
    window.history.replaceState(null, '', '/templates');
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [], delayMs: 0 }),
      templateService: createTemplateServiceFromInMemory({
        templates: [{ ...seedTemplate(), isDefault: true }],
        delayMs: 0,
      }),
    });
    await waitFor(() => {
      expect(document.querySelector(`a[data-template-id="${TEMPLATE_ID}"]`)).toBeTruthy();
    });

    chooseMenuAction(listItemMenu(TEMPLATE_ID), 'Supprimer');
    const confirm = await screen.findByRole('dialog');
    fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' }));

    const dialog = await screen.findByRole('dialog', { name: 'Tu n’as plus de template par défaut' });
    expect(within(dialog).queryByRole('button', { name: 'Fermer' })).toBeNull();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Compris' }));
    expect(window.location.pathname).toBe('/templates');
  });

  it('affiche le détail avec charges et budgets', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    expect(document.querySelectorAll('buddj-charge-item')).toHaveLength(1);
    fireEvent.click(screen.getByRole('tab', { name: 'Budgets' }));
    await waitFor(() => {
      expect(document.querySelectorAll('buddj-template-budget-card')).toHaveLength(1);
    });
  });

  it('renomme le template', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Renommer le template' }));
    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Modifier le template' })).toBeTruthy();
    });
    const input = document.querySelector('[data-budget-edit-label]') as HTMLInputElement;
    input.value = 'Plan renommé';
    fireEvent.input(input);
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Plan renommé', level: 1 })).toBeTruthy();
    });
  });

  it('active le template par défaut', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    const sw = screen.getByRole('switch', { name: /Template par défaut/i }) as HTMLInputElement;
    expect(sw.checked).toBe(false);
    fireEvent.click(sw);

    await waitFor(() => {
      const next = screen.getByRole('switch', { name: /Template par défaut/i }) as HTMLInputElement;
      expect(next.checked).toBe(true);
    });
  });

  it('rappelle qu’un template par défaut sera présélectionné à la création d’un mois', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    expect(screen.queryByRole('note', { name: 'Template par défaut' })).toBeNull();

    fireEvent.click(screen.getByRole('switch', { name: /Template par défaut/i }));

    await waitFor(() => {
      const note = screen.getByRole('note', { name: 'Template par défaut' });
      expect(note.textContent).toContain('présélectionné à la création d’un mois');
    });
  });

  it('duplique le template et ouvre la copie', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    const menu = screen.getByRole('button', { name: 'Actions sur le template' }).closest('buddj-actions-dropdown')!;
    chooseMenuAction(menu, 'Dupliquer');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test (copie)', level: 1 })).toBeTruthy();
    });
    expect(window.location.pathname).not.toBe(`/templates/${TEMPLATE_ID}`);
    expect(document.querySelectorAll('buddj-charge-item')).toHaveLength(1);
  });

  it('supprime le template après confirmation et revient à la liste', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    const menu = screen.getByRole('button', { name: 'Actions sur le template' }).closest('buddj-actions-dropdown')!;
    chooseMenuAction(menu, 'Supprimer');

    const dialog = await screen.findByRole('dialog');
    expect(dialog.textContent).toContain('Il contient 1 charge et 1 budget, supprimés avec lui.');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Supprimer' }));

    await waitFor(() => {
      expect(window.location.pathname).toBe('/templates');
      expect(screen.getByRole('heading', { name: 'Gérer les templates', level: 1 })).toBeTruthy();
    });
    expect(document.querySelector(`a[data-template-id="${TEMPLATE_ID}"]`)).toBeNull();
  });

  function bootstrapWithDefaultTemplate(path: string): void {
    window.history.replaceState(null, '', path);
    bootstrap({
      authService: createAuthServiceFromInMemory(true),
      monthService: createMonthServiceFromInMemory({ months: [], delayMs: 0 }),
      templateService: createTemplateServiceFromInMemory({
        templates: [{ ...seedTemplate(), isDefault: true }],
        delayMs: 0,
      }),
    });
  }

  it('prévient quand on décoche le template par défaut', async () => {
    shellDocument();
    bootstrapWithDefaultTemplate(`/templates/${TEMPLATE_ID}`);

    const sw = (await screen.findByRole('switch', { name: /Template par défaut/i })) as HTMLInputElement;
    expect(sw.checked).toBe(true);
    fireEvent.click(sw);

    const dialog = await screen.findByRole('dialog', { name: 'Tu n’as plus de template par défaut' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Voir les templates' }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/templates');
    });
  });

  it('prévient quand on supprime le template par défaut', async () => {
    shellDocument();
    bootstrapWithDefaultTemplate(`/templates/${TEMPLATE_ID}`);

    await screen.findByRole('heading', { name: '📆 Modèle test', level: 1 });
    const menu = screen.getByRole('button', { name: 'Actions sur le template' }).closest('buddj-actions-dropdown')!;
    chooseMenuAction(menu, 'Supprimer');
    const confirm = await screen.findByRole('dialog');
    fireEvent.click(within(confirm).getByRole('button', { name: 'Supprimer' }));

    await screen.findByRole('dialog', { name: 'Tu n’as plus de template par défaut' });
    await waitFor(() => {
      expect(window.location.pathname).toBe('/templates');
    });
  });

  it('ajoute puis supprime une charge', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });

    document.dispatchEvent(
      new CustomEvent('buddj-charge-add-done', {
        bubbles: true,
        detail: { label: 'Extra', amount: '25,00 €', emoji: '⚡' },
      }),
    );

    await waitFor(() => {
      expect(document.querySelectorAll('buddj-charge-item')).toHaveLength(2);
    });

    const extraItem = Array.from(document.getElementsByTagName('buddj-charge-item')).find(
      (el) => el.getAttribute('label') === 'Extra',
    );
    expect(extraItem).toBeTruthy();
    clickLineMenuAction(extraItem!, 'delete');

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer' }));

    await waitFor(() => {
      expect(document.querySelectorAll('buddj-charge-item')).toHaveLength(1);
    });
  });

  it('modifie une charge et un budget du template via le menu ⋮', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });

    clickLineMenuAction(document.querySelector(`buddj-charge-item[outflow-id="${OUTFLOW_ID}"]`)!, 'edit');
    const chargeDrawer = document.getElementById('charge-add-drawer')!;
    await waitFor(() => {
      expect(chargeDrawer.classList.contains('charge-add-drawer--open')).toBe(true);
    });
    expect(within(chargeDrawer).getByRole('heading', { name: 'Modifier la charge' })).toBeTruthy();
    await fillLineDrawer({ drawer: chargeDrawer, prefix: 'charge', label: 'Loyer T3', amountDigits: ['9', '5', '0'], waitFor });
    await waitFor(() => {
      const item = document.querySelector(`buddj-charge-item[outflow-id="${OUTFLOW_ID}"]`);
      expect(item?.getAttribute('label')).toBe('Loyer T3');
      expect(item?.getAttribute('amount')).toBe('950');
    });

    fireEvent.click(screen.getByRole('tab', { name: 'Budgets' }));
    clickLineMenuAction(document.querySelector(`buddj-template-budget-card[budget-id="${BUDGET_ID}"]`)!, 'edit');
    const budgetDrawer = document.getElementById('budget-add-drawer')!;
    await waitFor(() => {
      expect(budgetDrawer.classList.contains('budget-add-drawer--open')).toBe(true);
    });
    await fillLineDrawer({ drawer: budgetDrawer, prefix: 'budget', label: 'Courses bio', amountDigits: ['8', '0'], waitFor });
    await waitFor(() => {
      const card = document.querySelector(`buddj-template-budget-card[budget-id="${BUDGET_ID}"]`);
      expect(card?.getAttribute('name')).toBe('Courses bio');
      expect(card?.getAttribute('allocated')).toBe('80');
    });
    expectProjectedEuros(950 + 80);
  });

  it('ajoute puis supprime un budget', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('tab', { name: 'Budgets' }));

    document.dispatchEvent(
      new CustomEvent('buddj-budget-create-submit', {
        bubbles: true,
        composed: true,
        detail: { name: 'Loisirs test', initialBalance: 40 },
      }),
    );

    await waitFor(() => {
      expect(document.querySelectorAll('buddj-template-budget-card')).toHaveLength(2);
    });

    const cards = Array.from(document.getElementsByTagName('buddj-template-budget-card'));
    const loisirs = cards.find((c) => c.getAttribute('name') === 'Loisirs test');
    expect(loisirs).toBeTruthy();
    clickLineMenuAction(loisirs!, 'delete');

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
    });
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Confirmer' }));

    await waitFor(() => {
      expect(document.querySelectorAll('buddj-template-budget-card')).toHaveLength(1);
    });
  });
});

describe('détail template — total projeté (data-new-month-projected)', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('affiche charges + budgets au chargement (cohérent avec formatEuros)', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    const el = document.querySelector('[data-new-month-projected]');
    expect(el?.textContent?.trim()).toBe(formatEuros(150));
    expectProjectedEuros(150);
  });

  it('met à jour le total après ajout puis suppression d’une charge', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    expectProjectedEuros(150);

    document.dispatchEvent(
      new CustomEvent('buddj-charge-add-done', {
        bubbles: true,
        detail: { label: 'Extra', amount: '25,00 €', emoji: '⚡' },
      }),
    );
    await waitFor(() => {
      expectProjectedEuros(175);
    });

    const extraItem = Array.from(document.getElementsByTagName('buddj-charge-item')).find(
      (el) => el.getAttribute('label') === 'Extra',
    );
    clickLineMenuAction(extraItem!, 'delete');
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmer' }));

    await waitFor(() => {
      expectProjectedEuros(150);
    });
    expect(document.querySelector('[data-new-month-projected]')?.textContent?.trim()).toBe(formatEuros(150));
  });

  it('met à jour le total après ajout puis suppression d’un budget', async () => {
    shellDocument();
    bootstrapTemplates(`/templates/${TEMPLATE_ID}`);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: '📆 Modèle test', level: 1 })).toBeTruthy();
    });
    expectProjectedEuros(150);

    fireEvent.click(screen.getByRole('tab', { name: 'Budgets' }));
    document.dispatchEvent(
      new CustomEvent('buddj-budget-create-submit', {
        bubbles: true,
        composed: true,
        detail: { name: 'Loisirs test', initialBalance: 40 },
      }),
    );
    await waitFor(() => {
      expectProjectedEuros(190);
    });

    const loisirs = Array.from(document.getElementsByTagName('buddj-template-budget-card')).find(
      (c) => c.getAttribute('name') === 'Loisirs test',
    );
    clickLineMenuAction(loisirs!, 'delete');
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
    });
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmer' }));

    await waitFor(() => {
      expectProjectedEuros(150);
    });
    expect(document.querySelector('[data-new-month-projected]')?.textContent?.trim()).toBe(formatEuros(150));
  });
});
