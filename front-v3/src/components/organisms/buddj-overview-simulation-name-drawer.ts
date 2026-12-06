/**
 * Drawer « Sauvegarder la simulation » de la vue d’ensemble : demande l’emoji et le nom de la nouvelle simulation.
 * Rien n’est envoyé à l’API : `onValidate` reçoit le nom avec son emoji en tête, jamais vide.
 */
import type { BuddjEmojiPickerDrawerElement } from './buddj-emoji-picker-drawer.js';
import { getToast } from '../atoms/buddj-toast.js';
import { escapeHtml } from '../../shared/escape.js';
import { composeSimulationName, DEFAULT_SIMULATION_ICON } from '../../shared/overview-simulation-name.js';
import { attachInputClear } from '../../shared/input-clear.js';

export type OverviewSimulationNameOpenOptions = {
  onValidate: (name: string) => void;
};

export type BuddjOverviewSimulationNameDrawerElement = HTMLElement & {
  open: (o: OverviewSimulationNameOpenOptions) => void;
};

export class BuddjOverviewSimulationNameDrawer extends HTMLElement {
  static readonly tagName = 'buddj-overview-simulation-name-drawer';

  private _options: OverviewSimulationNameOpenOptions | null = null;
  private _emoji = DEFAULT_SIMULATION_ICON;

  open(options: OverviewSimulationNameOpenOptions): void {
    this._options = options;
    this._emoji = DEFAULT_SIMULATION_ICON;
    this.render();
    this.classList.add('charge-add-drawer--open');
    this.attachListeners();
    this.querySelector<HTMLInputElement>('[data-overview-name-input]')?.focus();
  }

  close(): void {
    this.classList.remove('charge-add-drawer--open');
  }

  private render(): void {
    this.innerHTML = `
      <div class="charge-add-drawer-backdrop" data-overview-name-backdrop></div>
      <div class="charge-add-drawer-panel" role="dialog" aria-modal="true" aria-label="Sauvegarder la simulation">
        <div class="charge-add-drawer-header">
          <h2 class="charge-add-drawer-title">Sauvegarder la simulation</h2>
        </div>
        <div class="charge-add-drawer-body">
          <div class="charge-add-drawer-field">
            <span class="charge-add-drawer-label">Nom</span>
            <div class="charge-add-drawer-label-row">
              <button type="button" class="charge-add-emoji-btn" data-overview-name-emoji aria-label="Choisir un emoji">${escapeHtml(this._emoji)}</button>
              <div class="buddj-input-clear-wrap">
                <input type="text" class="charge-add-drawer-input" data-overview-name-input placeholder="Ex. Année avec la voiture" aria-label="Nom">
                <button type="button" class="buddj-input-clear-btn" data-buddj-input-clear aria-label="Effacer le nom" hidden><span aria-hidden="true">×</span></button>
              </div>
            </div>
          </div>
        </div>
        <div class="charge-add-drawer-footer">
          <button type="button" class="btn charge-add-drawer-cancel">Annuler</button>
          <button type="button" class="btn charge-add-drawer-validate">Valider</button>
        </div>
      </div>
    `;
  }

  private attachListeners(): void {
    this.querySelector('[data-overview-name-backdrop]')?.addEventListener('click', () => this.close());
    this.querySelector('.charge-add-drawer-cancel')?.addEventListener('click', () => this.close());
    this.querySelector('.charge-add-drawer-validate')?.addEventListener('click', () => this.doValidate());
    this.querySelector('[data-overview-name-emoji]')?.addEventListener('click', () => this.openEmojiPicker());
    const input = this.querySelector<HTMLInputElement>('[data-overview-name-input]');
    const clearError = (): void => {
      input?.closest('.charge-add-drawer-field')?.classList.remove('charge-add-drawer-field--error');
    };
    input?.addEventListener('focus', clearError);
    input?.addEventListener('input', clearError);
    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.doValidate();
    });
    const clearWrap = input?.closest('.buddj-input-clear-wrap');
    if (clearWrap instanceof HTMLElement) attachInputClear({ root: clearWrap });
  }

  private openEmojiPicker(): void {
    const picker = document.getElementById('emoji-picker-drawer') as BuddjEmojiPickerDrawerElement | null;
    picker?.open({
      defaultEmoji: this._emoji,
      onSelect: (emoji: string) => {
        this._emoji = emoji;
        const btn = this.querySelector('[data-overview-name-emoji]');
        if (btn) btn.textContent = emoji;
      },
    });
  }

  private doValidate(): void {
    const input = this.querySelector<HTMLInputElement>('[data-overview-name-input]');
    const name = input?.value.trim() ?? '';
    if (!name) {
      input?.closest('.charge-add-drawer-field')?.classList.add('charge-add-drawer-field--error');
      getToast()?.show({ message: 'Le nom de la simulation est requis', variant: 'warning' });
      return;
    }
    this.close();
    this._options?.onValidate(composeSimulationName({ icon: this._emoji, text: name }));
  }
}

customElements.define(BuddjOverviewSimulationNameDrawer.tagName, BuddjOverviewSimulationNameDrawer);
