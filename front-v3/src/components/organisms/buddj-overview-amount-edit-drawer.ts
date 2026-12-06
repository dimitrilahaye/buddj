/**
 * Drawer « Modifier le montant » d’une ligne de la vue d’ensemble : montant, puis mois concernés parmi ceux
 * où la ligne apparaît (ce mois-ci, partout, ou au choix). Une ligne d’un seul mois n’a pas de sélecteur.
 * Rien n’est envoyé à l’API : `onSubmit` reçoit la saisie.
 */
import type { BuddjCalculatorDrawerElement } from './buddj-calculator-drawer.js';
import { getToast } from '../atoms/buddj-toast.js';
import { escapeAttr, escapeHtml } from '../../shared/escape.js';
import { formatEuros, parseEurosToNumber } from '../../shared/goal.js';
import { MONTH_NAMES_FR, MONTH_SHORT_NAMES_FR } from '../../shared/month-names.js';

export type OverviewAmountEditSubmit = {
  amount: number;
  /** Mois choisis (0 = janvier), triés, jamais vides. */
  months: number[];
};

export type OverviewAmountEditOpenOptions = {
  /** Libellé sans emoji, pour le titre. */
  label: string;
  /** Mois depuis lequel le drawer est ouvert : présélectionné. */
  monthIndex: number;
  /** Mois où la ligne apparaît. */
  months: readonly number[];
  /** Montant de la ligne dans le mois ouvert. */
  amount: number;
  onSubmit: (submit: OverviewAmountEditSubmit) => void;
};

export type BuddjOverviewAmountEditDrawerElement = HTMLElement & {
  open: (o: OverviewAmountEditOpenOptions) => void;
};

export class BuddjOverviewAmountEditDrawer extends HTMLElement {
  static readonly tagName = 'buddj-overview-amount-edit-drawer';

  private _options: OverviewAmountEditOpenOptions | null = null;
  private _amount = formatEuros(0);
  private _months = new Set<number>();

  open(options: OverviewAmountEditOpenOptions): void {
    this._options = options;
    this._amount = formatEuros(options.amount);
    this._months = new Set([options.monthIndex]);
    this.render();
    this.classList.add('charge-add-drawer--open');
    this.attachListeners();
  }

  close(): void {
    this.classList.remove('charge-add-drawer--open');
  }

  private render(): void {
    const options = this._options;
    if (!options) return;
    const scopes =
      options.months.length > 1
        ? `<fieldset class="charge-add-drawer-field overview-simulation-scopes">
            <legend class="charge-add-drawer-label">Mois concernés</legend>
            <div class="overview-scope-presets">
              <label class="spending-tracker-chip">
                <input type="radio" name="overview-amount-scope" data-overview-amount-preset="month">
                <span>Ce mois-ci</span>
              </label>
              <label class="spending-tracker-chip">
                <input type="radio" name="overview-amount-scope" data-overview-amount-preset="all">
                <span>Modifier partout</span>
              </label>
            </div>
            <div class="overview-scope-months">
              ${options.months
                .map(
                  (m) => `<label class="spending-tracker-chip overview-scope-month">
                <input type="checkbox" data-overview-amount-month="${m}" aria-label="${escapeAttr(MONTH_NAMES_FR[m] ?? '')}">
                <span aria-hidden="true">${escapeHtml(MONTH_SHORT_NAMES_FR[m] ?? '')}</span>
              </label>`,
                )
                .join('')}
            </div>
          </fieldset>`
        : '';
    this.innerHTML = `
      <div class="charge-add-drawer-backdrop" data-overview-amount-backdrop></div>
      <div class="charge-add-drawer-panel" role="dialog" aria-modal="true" aria-label="Modifier le montant">
        <div class="charge-add-drawer-header">
          <h2 class="charge-add-drawer-title">${escapeHtml(options.label)} (${escapeHtml(MONTH_NAMES_FR[options.monthIndex] ?? '')})</h2>
        </div>
        <div class="charge-add-drawer-body">
          <label class="charge-add-drawer-field">
            <span class="charge-add-drawer-label">Montant</span>
            <button type="button" class="charge-add-drawer-amount" data-overview-amount aria-label="Montant (ouvrir la calculatrice)">${escapeHtml(this._amount)}</button>
          </label>
          ${scopes}
        </div>
        <div class="charge-add-drawer-footer">
          <button type="button" class="btn charge-add-drawer-cancel">Annuler</button>
          <button type="button" class="btn charge-add-drawer-validate">Valider</button>
        </div>
      </div>
    `;
  }

  private attachListeners(): void {
    this.querySelector('[data-overview-amount-backdrop]')?.addEventListener('click', () => this.close());
    this.querySelector('[data-overview-amount]')?.addEventListener('click', () => this.openCalculator());
    this.querySelectorAll<HTMLInputElement>('[data-overview-amount-preset]').forEach((preset) => {
      preset.addEventListener('change', () => {
        if (!preset.checked || !this._options) return;
        this._months =
          preset.dataset.overviewAmountPreset === 'all'
            ? new Set(this._options.months)
            : new Set([this._options.monthIndex]);
        this.syncScope();
      });
    });
    this.querySelectorAll<HTMLInputElement>('[data-overview-amount-month]').forEach((chip) => {
      chip.addEventListener('change', () => {
        const month = Number(chip.dataset.overviewAmountMonth);
        if (chip.checked) this._months.add(month);
        else this._months.delete(month);
        this.syncScope();
      });
    });
    this.syncScope();
    this.querySelector('.charge-add-drawer-cancel')?.addEventListener('click', () => this.close());
    this.querySelector('.charge-add-drawer-validate')?.addEventListener('click', () => this.doValidate());
  }

  /** Pastilles = sélection ; raccourcis cochés seulement s’ils correspondent exactement à la sélection. */
  private syncScope(): void {
    const options = this._options;
    if (!options) return;
    this.querySelectorAll<HTMLInputElement>('[data-overview-amount-month]').forEach((chip) => {
      chip.checked = this._months.has(Number(chip.dataset.overviewAmountMonth));
    });
    const onlyCurrent = this._months.size === 1 && this._months.has(options.monthIndex);
    const all = this._months.size === options.months.length;
    this.querySelectorAll<HTMLInputElement>('[data-overview-amount-preset]').forEach((preset) => {
      preset.checked = preset.dataset.overviewAmountPreset === 'all' ? all : onlyCurrent;
    });
  }

  private openCalculator(): void {
    const calculator = document.getElementById('calculator-drawer') as BuddjCalculatorDrawerElement;
    calculator?.open({
      title: 'Montant',
      initialValue: this._amount,
      startWithInitialValue: true,
      onValidate: (value: string) => {
        this._amount = value;
        const el = this.querySelector('[data-overview-amount]');
        if (el) el.textContent = value;
      },
      onCancel: () => {},
    });
  }

  private doValidate(): void {
    const options = this._options;
    if (!options) return;
    const toast = getToast();
    const amount = parseEurosToNumber(this._amount);
    if (amount <= 0) {
      toast?.show({ message: 'Le montant doit être supérieur à 0', variant: 'warning' });
      return;
    }
    if (this._months.size === 0) {
      toast?.show({ message: 'Choisissez au moins un mois', variant: 'warning' });
      return;
    }
    this.close();
    options.onSubmit({ amount, months: [...this._months].sort((a, b) => a - b) });
  }
}

customElements.define(BuddjOverviewAmountEditDrawer.tagName, BuddjOverviewAmountEditDrawer);
