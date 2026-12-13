/**
 * Drawer d’ajout d’une dépense dans un budget : emoji (picker global), label, montant (calculette globale),
 * date (calendrier en mode jour, aujourd’hui par défaut), Annuler / Valider.
 * Même modèle que l’ajout de charge. En édition (`onValidate` fourni), pré-remplit les champs et rend la main
 * à l’appelant au lieu d’émettre `buddj-expense-add-submit`.
 */
import type { BuddjEmojiPickerDrawerElement } from './buddj-emoji-picker-drawer.js';
import { getToast } from '../atoms/buddj-toast.js';
import type { BuddjCalculatorDrawerElement } from './buddj-calculator-drawer.js';
import { escapeAttr, escapeHtml } from '../../shared/escape.js';
import { attachInputClear } from '../../shared/input-clear.js';
import type { SuggestLabelsUseCase } from '../../application/label-suggestion/suggest-labels.js';
import { attachLabelAutocomplete } from '../../shared/label-autocomplete.js';
import { parseEurosToNumber } from '../../shared/goal.js';
import { formatDay } from '../../shared/format-day.js';
import { todayIso } from '../../application/spending-tracker/spending-tracker-range.js';
import './buddj-date-range-picker-drawer.js';
import type { BuddjDateRangePickerDrawerElement } from './buddj-date-range-picker-drawer.js';

const DEFAULT_EXPENSE_EMOJI = '🛒';
const DEFAULT_TITLE = 'Ajouter une dépense';

/**
 * Callback d’édition : libellé API (emoji + texte), montant numérique et jour (YYYY-MM-DD),
 * ce dernier seulement s’il a été changé.
 */
export type ExpenseDrawerOnValidate = (apiLabel: string, amount: number, date?: string) => void;

export type BuddjExpenseAddDrawerOpenOptions = {
  weeklyBudgetId?: string;
  title?: string;
  initialLabel?: string;
  /** Montant formaté (ex. « 12,50 € »). */
  initialAmount?: string;
  initialEmoji?: string;
  /** Jour de la dépense (YYYY-MM-DD) ; aujourd’hui si absent. */
  initialDay?: string;
  onValidate?: ExpenseDrawerOnValidate;
  /** Propose en autocomplétion les libellés déjà saisis (écrans Charges et Budgets). */
  withLabelSuggestions?: boolean;
};

export type BuddjExpenseAddDrawerElement = HTMLElement & {
  open: (opts?: BuddjExpenseAddDrawerOpenOptions) => void;
  init?: (deps: { suggestLabels: SuggestLabelsUseCase }) => void;
};

export class BuddjExpenseAddDrawer extends HTMLElement {
  static readonly tagName = 'buddj-expense-add-drawer';

  private _label = '';
  private _amount = '0,00 €';
  private _emoji = DEFAULT_EXPENSE_EMOJI;
  private _weeklyBudgetId = '';
  private _title = DEFAULT_TITLE;
  private _today = '';
  private _initialDate = '';
  private _date = '';
  private _onValidate: ExpenseDrawerOnValidate | null = null;
  private _suggestLabels: SuggestLabelsUseCase | null = null;
  private _withLabelSuggestions = false;
  private _detachLabelAutocomplete: (() => void) | null = null;

  init({ suggestLabels }: { suggestLabels: SuggestLabelsUseCase }): void {
    this._suggestLabels = suggestLabels;
  }

  open(opts?: BuddjExpenseAddDrawerOpenOptions): void {
    this._weeklyBudgetId = opts?.weeklyBudgetId ?? '';
    this._title = opts?.title ?? DEFAULT_TITLE;
    this._label = opts?.initialLabel ?? '';
    this._amount = opts?.initialAmount ?? '0,00 €';
    this._emoji = opts?.initialEmoji ?? DEFAULT_EXPENSE_EMOJI;
    this._today = todayIso();
    this._initialDate = opts?.initialDay ?? this._today;
    this._date = this._initialDate;
    this._onValidate = opts?.onValidate ?? null;
    this.render();
    this._withLabelSuggestions = opts?.withLabelSuggestions ?? false;
    this.classList.add('expense-add-drawer--open');
    this.attachListeners();
    this.attachLabelSuggestions();
  }

  close(): void {
    this.classList.remove('expense-add-drawer--open');
    this.detachLabelSuggestions();
    this._onValidate = null;
  }

  private render(): void {
    this.innerHTML = `
      <div class="expense-add-drawer-backdrop" data-expense-add-backdrop></div>
      <div class="expense-add-drawer-panel" role="dialog" aria-modal="true" aria-label="${escapeAttr(this._title)}">
        <div class="expense-add-drawer-header">
          <h2 class="expense-add-drawer-title">${escapeHtml(this._title)}</h2>
        </div>
        <div class="expense-add-drawer-body">
          <div class="expense-add-drawer-field">
            <span class="expense-add-drawer-label">Libellé</span>
            <div class="expense-add-drawer-label-row">
              <button type="button" class="expense-add-emoji-btn" data-expense-add-emoji aria-label="Choisir un emoji">${escapeHtml(this._emoji)}</button>
              <div class="buddj-input-clear-wrap">
                <input type="text" class="expense-add-drawer-input" data-expense-add-label placeholder="Ex. Billet train" value="${escapeAttr(this._label)}" aria-label="Libellé de la dépense">
                <button type="button" class="buddj-input-clear-btn" data-buddj-input-clear aria-label="Effacer le libellé" hidden><span aria-hidden="true">×</span></button>
              </div>
            </div>
          </div>
          <label class="expense-add-drawer-field">
            <span class="expense-add-drawer-label">Montant</span>
            <button type="button" class="expense-add-drawer-amount" data-expense-add-amount aria-label="Montant (ouvrir la calculatrice)">${escapeHtml(this._amount)}</button>
          </label>
          <div class="expense-add-drawer-field">
            <span class="expense-add-drawer-label">Date</span>
            <button type="button" class="expense-add-drawer-amount" data-expense-add-date aria-haspopup="dialog" aria-label="Date : ${escapeAttr(formatDay(this._date))}">${escapeHtml(formatDay(this._date))}</button>
          </div>
        </div>
        <div class="expense-add-drawer-footer">
          <button type="button" class="btn expense-add-drawer-cancel">Annuler</button>
          <button type="button" class="btn expense-add-drawer-validate">Valider</button>
        </div>
      </div>
      <buddj-date-range-picker-drawer></buddj-date-range-picker-drawer>
    `;
  }

  private attachListeners(): void {
    const backdrop = this.querySelector('[data-expense-add-backdrop]');
    backdrop?.addEventListener('click', () => this.close());

    const emojiBtn = this.querySelector('[data-expense-add-emoji]');
    emojiBtn?.addEventListener('click', () => this.openEmojiPicker());

    const labelInput = this.querySelector('[data-expense-add-label]');
    const clearLabelError = (): void => {
      labelInput?.closest('.expense-add-drawer-field')?.classList.remove('expense-add-drawer-field--error');
    };
    labelInput?.addEventListener('focus', clearLabelError);
    labelInput?.addEventListener('input', clearLabelError);

    const labelClearWrap = this.querySelector('[data-expense-add-label]')?.closest('.buddj-input-clear-wrap');
    if (labelClearWrap instanceof HTMLElement) attachInputClear({ root: labelClearWrap });

    const amountBtn = this.querySelector('[data-expense-add-amount]');
    amountBtn?.addEventListener('click', () => this.openCalculator());

    this.querySelector('[data-expense-add-date]')?.addEventListener('click', () => this.openDatePicker());

    const cancelBtn = this.querySelector('.expense-add-drawer-cancel');
    cancelBtn?.addEventListener('click', () => this.close());

    const validateBtn = this.querySelector('.expense-add-drawer-validate');
    validateBtn?.addEventListener('click', () => this.doValidate());
  }

  private openEmojiPicker(): void {
    const picker = document.getElementById('emoji-picker-drawer') as BuddjEmojiPickerDrawerElement;
    picker?.open({
      defaultEmoji: this._emoji,
      onSelect: (emoji: string) => {
        this._emoji = emoji;
        this.updateEmojiDisplay();
      },
    });
  }

  private attachLabelSuggestions(): void {
    this.detachLabelSuggestions();
    const input = this.querySelector('[data-expense-add-label]');
    if (!this._withLabelSuggestions || !this._suggestLabels || !(input instanceof HTMLInputElement)) return;
    this._detachLabelAutocomplete = attachLabelAutocomplete({
      input,
      suggestLabels: this._suggestLabels,
      onPick: ({ emoji }) => {
        if (!emoji) return;
        this._emoji = emoji;
        this.updateEmojiDisplay();
      },
    });
  }

  private detachLabelSuggestions(): void {
    this._detachLabelAutocomplete?.();
    this._detachLabelAutocomplete = null;
  }

  private updateEmojiDisplay(): void {
    const el = this.querySelector('[data-expense-add-emoji]');
    if (el) el.textContent = this._emoji;
  }

  private openCalculator(): void {
    const calculator = document.getElementById('calculator-drawer') as BuddjCalculatorDrawerElement;
    calculator?.open({
      title: 'Montant',
      initialValue: this._amount,
      startWithInitialValue: this._amount !== '0,00 €',
      onValidate: (value: string) => {
        this._amount = value;
        this.updateAmountDisplay();
      },
      onCancel: () => {},
    });
  }

  private openDatePicker(): void {
    const picker = this.querySelector('buddj-date-range-picker-drawer') as BuddjDateRangePickerDrawerElement | null;
    picker?.open({
      mode: 'day',
      range: { from: this._date, to: this._date },
      today: this._today,
      onValidate: ({ from }) => {
        this._date = from;
        const button = this.querySelector('[data-expense-add-date]');
        if (button) {
          button.textContent = formatDay(from);
          button.setAttribute('aria-label', `Date : ${formatDay(from)}`);
        }
      },
    });
  }

  private updateAmountDisplay(): void {
    const el = this.querySelector('[data-expense-add-amount]');
    if (el) el.textContent = this._amount;
  }

  private doValidate(): void {
    const labelInput = this.querySelector('[data-expense-add-label]') as HTMLInputElement;
    this._label = labelInput?.value?.trim() ?? '';
    const toast = getToast();
    if (!this._label) {
      labelInput?.closest('.expense-add-drawer-field')?.classList.add('expense-add-drawer-field--error');
      toast?.show({ message: 'Le champ libellé est requis', variant: 'warning' });
      return;
    }
    if (!this._weeklyBudgetId && !this._onValidate) {
      toast?.show({ message: 'Impossible d’associer la dépense à un budget', variant: 'warning' });
      return;
    }
    const amountNum = parseEurosToNumber(this._amount);
    if (amountNum <= 0) {
      toast?.show({ message: 'Le montant doit être supérieur à 0', variant: 'warning' });
      return;
    }
    const apiLabel = `${this._emoji} ${this._label}`.trim();
    const onValidate = this._onValidate;
    this.close();
    if (onValidate) {
      onValidate(apiLabel, amountNum, this._date !== this._initialDate ? this._date : undefined);
      return;
    }
    this.dispatchEvent(
      new CustomEvent('buddj-expense-add-submit', {
        bubbles: true,
        composed: true,
        detail: {
          weeklyBudgetId: this._weeklyBudgetId,
          label: apiLabel,
          amount: amountNum,
          date: this._date,
        },
      }),
    );
  }
}

customElements.define(BuddjExpenseAddDrawer.tagName, BuddjExpenseAddDrawer);
