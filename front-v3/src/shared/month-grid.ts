/**
 * Grille des douze mois (6 × 2) qui choisit le mois affiché : un onglet par mois, un panneau par mois,
 * seul le panneau du mois choisi est visible. Partagée par les sorties annuelles et les simulations.
 */
import { escapeAttr, escapeHtml } from './escape.js';
import { MONTH_NAMES_FR, MONTH_SHORT_NAMES_FR } from './month-names.js';

export type MonthGridCell = {
  /** 0 = janvier. */
  monthIndex: number;
  /** Nom accessible de l’onglet ; le nom du mois par défaut. */
  ariaLabel?: string;
  /** Classes ajoutées à l’onglet (ex. solde négatif). */
  extraClass?: string;
  /** Mois qui a du contenu : mis en avant. */
  filled?: boolean;
  /** HTML affiché sous l’abréviation du mois (ex. solde arrondi). */
  detailHtml?: string;
};

/** Mois en cours, choisi par défaut à l’ouverture d’un écran. */
export function currentMonthIndex(now: Date = new Date()): number {
  return now.getMonth();
}

export function monthTabId({ idPrefix, monthIndex }: { idPrefix: string; monthIndex: number }): string {
  return `${idPrefix}-month-tab-${monthIndex}`;
}

export function monthPanelId({ idPrefix, monthIndex }: { idPrefix: string; monthIndex: number }): string {
  return `${idPrefix}-month-panel-${monthIndex}`;
}

export function monthGridHtml({
  idPrefix,
  selectedMonth,
  cells,
}: {
  idPrefix: string;
  selectedMonth: number;
  cells: MonthGridCell[];
}): string {
  return cells
    .map((cell) => {
      const selected = cell.monthIndex === selectedMonth;
      const classes = [
        'month-grid__month',
        cell.filled ? 'month-grid__month--filled' : '',
        selected ? 'month-grid__month--selected' : '',
        cell.extraClass ?? '',
      ]
        .filter(Boolean)
        .join(' ');
      const label = cell.ariaLabel ?? MONTH_NAMES_FR[cell.monthIndex]!;
      const detail = cell.detailHtml ? `<span class="month-grid__detail" aria-hidden="true">${cell.detailHtml}</span>` : '';
      return `<button type="button" role="tab" class="${classes}" id="${monthTabId({ idPrefix, monthIndex: cell.monthIndex })}" aria-controls="${monthPanelId({ idPrefix, monthIndex: cell.monthIndex })}" aria-selected="${selected ? 'true' : 'false'}" aria-label="${escapeAttr(label)}" data-month-grid-index="${cell.monthIndex}">
        <span class="month-grid__name" aria-hidden="true">${escapeHtml(MONTH_SHORT_NAMES_FR[cell.monthIndex]!)}</span>${detail}
      </button>`;
    })
    .join('');
}

/** Attributs d’un panneau de mois : nommé par le mois, masqué s’il n’est pas choisi. */
export function monthPanelAttrs({
  idPrefix,
  monthIndex,
  selectedMonth,
}: {
  idPrefix: string;
  monthIndex: number;
  selectedMonth: number;
}): string {
  const hidden = monthIndex === selectedMonth ? '' : ' hidden';
  return `role="tabpanel" id="${monthPanelId({ idPrefix, monthIndex })}" aria-label="${escapeAttr(MONTH_NAMES_FR[monthIndex]!)}" data-month-panel="${monthIndex}"${hidden}`;
}

/** Même chose que `monthPanelAttrs`, sur un élément déjà créé. */
export function setMonthPanelAttrs(
  panel: HTMLElement,
  { idPrefix, monthIndex, selectedMonth }: { idPrefix: string; monthIndex: number; selectedMonth: number },
): void {
  panel.setAttribute('role', 'tabpanel');
  panel.id = monthPanelId({ idPrefix, monthIndex });
  panel.setAttribute('aria-label', MONTH_NAMES_FR[monthIndex]!);
  panel.dataset.monthPanel = String(monthIndex);
  panel.hidden = monthIndex !== selectedMonth;
}

/** Affiche le mois choisi sans re-render : onglet sélectionné, seul son panneau visible. */
export function showMonth({ root, monthIndex }: { root: ParentNode; monthIndex: number }): void {
  root.querySelectorAll<HTMLElement>('[data-month-grid-index]').forEach((tab) => {
    const selected = Number(tab.dataset.monthGridIndex) === monthIndex;
    tab.classList.toggle('month-grid__month--selected', selected);
    tab.setAttribute('aria-selected', selected ? 'true' : 'false');
  });
  root.querySelectorAll<HTMLElement>('[data-month-panel]').forEach((panel) => {
    panel.hidden = Number(panel.dataset.monthPanel) !== monthIndex;
  });
}
