import { fireEvent, within } from '@testing-library/dom';

/**
 * Ouvre un menu ⋮ (`buddj-actions-dropdown`) par son bouton, comme un utilisateur, puis choisit l’action
 * par son libellé. Échoue si le menu ne s’ouvre pas ou ne se referme pas après le choix.
 */
export function chooseMenuAction(dropdown: Element, actionName: string): void {
  const trigger = dropdown.querySelector(':scope > [slot="trigger"]');
  if (!trigger) throw new Error('Bouton ⋮ introuvable dans le menu');
  fireEvent.click(trigger);
  if (!dropdown.hasAttribute('open')) throw new Error('Le menu ⋮ ne s’est pas ouvert');
  fireEvent.click(within(dropdown as HTMLElement).getByRole('button', { name: actionName }));
  if (dropdown.hasAttribute('open')) throw new Error(`Le menu ⋮ est resté ouvert après « ${actionName} »`);
}

const LINE_ACTION_NAMES = { edit: 'Modifier', delete: 'Supprimer' } as const;

/** Ouvre le menu ⋮ d’une ligne (dépense, charge, budget de template/annuel) et clique sur l’action. */
export function clickLineMenuAction(row: Element, action: 'edit' | 'delete'): void {
  const dropdown = row.querySelector('buddj-actions-dropdown');
  if (!dropdown) throw new Error('Menu ⋮ introuvable sur la ligne');
  chooseMenuAction(dropdown, LINE_ACTION_NAMES[action]);
}

/**
 * Remplit un drawer d’ajout/édition (dépense, charge, budget) : libellé puis montant via la calculatrice.
 * `prefix` : `expense` | `charge` | `budget` (sélecteurs `data-<prefix>-add-*`).
 */
export async function fillLineDrawer({
  drawer,
  prefix,
  label,
  amountDigits,
  waitFor,
}: {
  drawer: HTMLElement;
  prefix: 'expense' | 'charge' | 'budget';
  label: string;
  /** Touches de la calculatrice, ex. ['1', '8', ',', '5']. */
  amountDigits: string[];
  waitFor: (cb: () => void) => Promise<unknown>;
}): Promise<void> {
  const labelInput = drawer.querySelector(`[data-${prefix}-add-label]`) as HTMLInputElement;
  fireEvent.input(labelInput, { target: { value: label } });
  fireEvent.click(drawer.querySelector(`[data-${prefix}-add-amount]`)!);
  const calc = document.getElementById('calculator-drawer')!;
  await waitFor(() => {
    if (!calc.classList.contains('calculator-drawer--open')) throw new Error('calculatrice fermée');
  });
  fireEvent.click(calc.querySelector('[data-action="clear"]')!);
  for (const digit of amountDigits) {
    fireEvent.click(calc.querySelector(`[data-digit="${digit}"]`)!);
  }
  const validateCalc = Array.from(calc.querySelectorAll('button')).find((b) => b.textContent?.trim() === 'Valider');
  fireEvent.click(validateCalc!);
  fireEvent.click(drawer.querySelector(`.${prefix}-add-drawer-validate`)!);
}
