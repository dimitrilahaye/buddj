/**
 * Drawer « Simuler une charge / un budget » de la vue d’ensemble : emoji, libellé, montant, portée
 * (ce mois-ci ou tous les mois). Même allure que le drawer d’ajout de charge annuelle.
 * Rien n’est envoyé à l’API : `onSubmit` reçoit la saisie.
 */
import type { BuddjEmojiPickerDrawerElement } from './buddj-emoji-picker-drawer.js';
import type { BuddjCalculatorDrawerElement } from './buddj-calculator-drawer.js';
import type { OverviewLineKind } from '../../application/overview/overview-projection.js';
import { getToast } from '../atoms/buddj-toast.js';
import { escapeHtml } from '../../shared/escape.js';
import { attachInputClear } from '../../shared/input-clear.js';
import { parseEurosToNumber } from '../../shared/goal.js';
import { MONTH_NAMES_FR, MONTH_SHORT_NAMES_FR } from '../../shared/month-names.js';

const DEFAULT_EMOJI = '💰';
const INITIAL_AMOUNT = '0,00 €';
const ALL_MONTHS = MONTH_NAMES_FR.map((_, i) => i);

export type OverviewSimulationAddSubmit = {
  label: string;
  emoji: string;
  amount: number;
  /** Index des mois choisis (0 = janvier), triés, jamais vide. */
  months: number[];
};

export type OverviewSimulationAddOpenOptions = {
  kind: OverviewLineKind;
  /** Mois depuis lequel le drawer est ouvert : présélectionné (« Ce mois-ci »). */
  monthIndex: number;
  onSubmit: (submit: OverviewSimulationAddSubmit) => void;
};

export type BuddjOverviewSimulationAddDrawerElement = HTMLElement & {
  open: (o: OverviewSimulationAddOpenOptions) => void;
};

export class BuddjOverviewSimulationAddDrawer extends HTMLElement {
  static readonly tagName = 'buddj-overview-simulation-add-drawer';

  private _options: OverviewSimulationAddOpenOptions | null = null;
  private _amount = INITIAL_AMOUNT;
  private _emoji = DEFAULT_EMOJI;
  private _months = new Set<number>();

  open(options: OverviewSimulationAddOpenOptions): void {
    this._options = options;
    this._amount = INITIAL_AMOUNT;
    this._emoji = DEFAULT_EMOJI;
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
    const dialogTitle = options.kind === 'charge' ? 'Simuler une charge' : 'Simuler un budget';
    this.innerHTML = `
      <div class="charge-add-drawer-backdrop" data-overview-sim-backdrop></div>
      <div class="charge-add-drawer-panel" role="dialog" aria-modal="true" aria-label="${dialogTitle}">
        <div class="charge-add-drawer-header">
          <h2 class="charge-add-drawer-title">${dialogTitle} (${escapeHtml(MONTH_NAMES_FR[options.monthIndex] ?? '')})</h2>
        </div>
        <div class="charge-add-drawer-body">
          <div class="charge-add-drawer-field">
            <span class="charge-add-drawer-label">Libellé</span>
            <div class="charge-add-drawer-label-row">
              <button type="button" class="charge-add-emoji-btn" data-overview-sim-emoji aria-label="Choisir un emoji">${escapeHtml(this._emoji)}</button>
              <div class="buddj-input-clear-wrap">
                <input type="text" class="charge-add-drawer-input" data-overview-sim-label placeholder="Ex. Abonnement streaming" aria-label="Libellé">
                <button type="button" class="buddj-input-clear-btn" data-buddj-input-clear aria-label="Effacer le libellé" hidden><span aria-hidden="true">×</span></button>
              </div>
            </div>
          </div>
          <label class="charge-add-drawer-field">
            <span class="charge-add-drawer-label">Montant</span>
            <button type="button" class="charge-add-drawer-amount" data-overview-sim-amount aria-label="Montant (ouvrir la calculatrice)">${escapeHtml(this._amount)}</button>
          </label>
          <fieldset class="charge-add-drawer-field overview-simulation-scopes">
            <legend class="charge-add-drawer-label">Portée</legend>
            <div class="overview-scope-presets">
              <label class="spending-tracker-chip">
                <input type="radio" name="overview-simulation-scope" value="month" data-overview-scope-preset="month">
                <span>Ce mois-ci</span>
              </label>
              <label class="spending-tracker-chip">
                <input type="radio" name="overview-simulation-scope" value="all" data-overview-scope-preset="all">
                <span>Tous les mois</span>
              </label>
            </div>
            <div class="overview-scope-months">
              ${MONTH_SHORT_NAMES_FR.map(
                (short, i) => `<label class="spending-tracker-chip overview-scope-month">
                <input type="checkbox" data-overview-scope-month="${i}" aria-label="${MONTH_NAMES_FR[i]}">
                <span aria-hidden="true">${short}</span>
              </label>`,
              ).join('')}
            </div>
          </fieldset>
        </div>
        <div class="charge-add-drawer-footer">
          <button type="button" class="btn charge-add-drawer-cancel">Annuler</button>
          <button type="button" class="btn charge-add-drawer-validate">Valider</button>
        </div>
      </div>
    `;
  }

  private attachListeners(): void {
    this.querySelector('[data-overview-sim-backdrop]')?.addEventListener('click', () => this.close());
    this.querySelector('[data-overview-sim-emoji]')?.addEventListener('click', () => this.openEmojiPicker());

    const labelInput = this.querySelector('[data-overview-sim-label]');
    const clearLabelError = (): void => {
      labelInput?.closest('.charge-add-drawer-field')?.classList.remove('charge-add-drawer-field--error');
    };
    labelInput?.addEventListener('focus', clearLabelError);
    labelInput?.addEventListener('input', clearLabelError);
    const labelClearWrap = labelInput?.closest('.buddj-input-clear-wrap');
    if (labelClearWrap instanceof HTMLElement) attachInputClear({ root: labelClearWrap });

    this.querySelector('[data-overview-sim-amount]')?.addEventListener('click', () => this.openCalculator());
    this.querySelectorAll<HTMLInputElement>('[data-overview-scope-preset]').forEach((preset) => {
      preset.addEventListener('change', () => {
        if (!preset.checked) return;
        this._months =
          preset.dataset.overviewScopePreset === 'all' ? new Set(ALL_MONTHS) : new Set([this._options?.monthIndex ?? 0]);
        this.syncScope();
      });
    });
    this.querySelectorAll<HTMLInputElement>('[data-overview-scope-month]').forEach((chip) => {
      chip.addEventListener('change', () => {
        const month = Number(chip.dataset.overviewScopeMonth);
        if (chip.checked) this._months.add(month);
        else this._months.delete(month);
        this.syncScope();
      });
    });
    this.syncScope();
    this.querySelector('.charge-add-drawer-cancel')?.addEventListener('click', () => this.close());
    this.querySelector('.charge-add-drawer-validate')?.addEventListener('click', () => this.doValidate());
  }

  /** Pastilles de mois = sélection ; raccourcis cochés seulement s’ils correspondent exactement à la sélection. */
  private syncScope(): void {
    this.querySelectorAll<HTMLInputElement>('[data-overview-scope-month]').forEach((chip) => {
      chip.checked = this._months.has(Number(chip.dataset.overviewScopeMonth));
    });
    const onlyCurrent = this._months.size === 1 && this._months.has(this._options?.monthIndex ?? -1);
    const all = this._months.size === ALL_MONTHS.length;
    this.querySelectorAll<HTMLInputElement>('[data-overview-scope-preset]').forEach((preset) => {
      preset.checked = preset.dataset.overviewScopePreset === 'all' ? all : onlyCurrent;
    });
  }

  private openEmojiPicker(): void {
    const picker = document.getElementById('emoji-picker-drawer') as BuddjEmojiPickerDrawerElement;
    picker?.open({
      defaultEmoji: this._emoji,
      onSelect: (emoji: string) => {
        this._emoji = emoji;
        const el = this.querySelector('[data-overview-sim-emoji]');
        if (el) el.textContent = emoji;
      },
    });
  }

  private openCalculator(): void {
    const calculator = document.getElementById('calculator-drawer') as BuddjCalculatorDrawerElement;
    calculator?.open({
      title: 'Montant',
      initialValue: this._amount,
      startWithInitialValue: this._amount !== INITIAL_AMOUNT,
      onValidate: (value: string) => {
        this._amount = value;
        const el = this.querySelector('[data-overview-sim-amount]');
        if (el) el.textContent = value;
      },
      onCancel: () => {},
    });
  }

  private doValidate(): void {
    const options = this._options;
    if (!options) return;
    const labelInput = this.querySelector<HTMLInputElement>('[data-overview-sim-label]');
    const label = labelInput?.value?.trim() ?? '';
    const toast = getToast();
    if (!label) {
      labelInput?.closest('.charge-add-drawer-field')?.classList.add('charge-add-drawer-field--error');
      toast?.show({ message: 'Le champ libellé est requis', variant: 'warning' });
      return;
    }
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
    options.onSubmit({ label, emoji: this._emoji, amount, months: [...this._months].sort((a, b) => a - b) });
  }
}

customElements.define(BuddjOverviewSimulationAddDrawer.tagName, BuddjOverviewSimulationAddDrawer);
