/**
 * Écran d’une simulation de la vue d’ensemble : projection de janvier à décembre d’une copie du template par défaut
 * et des sorties annuelles, total et solde (salaire moins total) par mois, bilan annuel.
 * Sans `simulationId`, c’est une nouvelle simulation copiée à l’ouverture ; sinon la simulation enregistrée.
 * Salaire, exclusions, montants et lignes ajoutées se modifient localement jusqu’à l’enregistrement.
 */
import type {
  OverviewSimulationFailed,
  OverviewSimulationSaved,
  OverviewSimulationsStore,
  OverviewSimulationWriteAction,
} from '../../application/overview/overview-simulations-store.js';
import type { OverviewSimulationView } from '../../application/overview/overview-simulation-service.js';
import type { BuddjOverviewSimulationNameDrawerElement } from '../organisms/buddj-overview-simulation-name-drawer.js';
import type { BuddjConfirmModalElement } from '../molecules/buddj-confirm-modal.js';
import type { LeaveGuard } from '../../router.js';
import type { BuddjEmojiPickerDrawerElement } from '../organisms/buddj-emoji-picker-drawer.js';
import { composeSimulationName, splitSimulationName } from '../../shared/overview-simulation-name.js';
import type { BuddjCalculatorDrawerElement } from '../organisms/buddj-calculator-drawer.js';
import type { BuddjOverviewSimulationAddDrawerElement } from '../organisms/buddj-overview-simulation-add-drawer.js';
import type { BuddjOverviewAmountEditDrawerElement } from '../organisms/buddj-overview-amount-edit-drawer.js';
import {
  addLine,
  excludeFromAllMonths,
  hasOverviewChanges,
  isAllMonths,
  lineAmountForMonth,
  projectOverview,
  removeLine,
  removeLineFromMonth,
  setLineAmount,
  setLineExcluded,
  setOverviewName,
  setOverviewSalary,
  type OverviewLine,
  type OverviewLineKind,
  type OverviewLineOrigin,
  type OverviewMonth,
  type OverviewSimulation,
} from '../../application/overview/overview-projection.js';
import { formatEuros, parseEurosToNumber } from '../../shared/goal.js';
import { escapeAttr, escapeHtml } from '../../shared/escape.js';
import { splitLeadingEmoji } from '../../shared/emoji-label.js';
import { PROJECTED_SIMULATION_RESET_ICON_SVG } from '../../shared/projected-simulation.js';
import { getToast } from '../atoms/buddj-toast.js';
import { MONTH_NAMES_FR, MONTH_SHORT_NAMES_FR } from '../../shared/month-names.js';

const MONTH_NAMES = MONTH_NAMES_FR;
const MONTH_SHORT_NAMES = MONTH_SHORT_NAMES_FR;

const DEFAULT_ICON = '💰';

const TAB_LABELS: Record<OverviewLineKind, string> = { charge: 'Charges', budget: 'Budgets' };

function formatSignedEuros(value: number): string {
  return value > 0 ? `+${formatEuros(value)}` : formatEuros(value);
}

function formatSignedShort(value: number): string {
  const rounded = Math.round(value);
  return rounded > 0 ? `+${rounded}` : String(rounded);
}

function balanceClass(value: number): string {
  return value < 0 ? 'overview-balance overview-balance--negative' : 'overview-balance overview-balance--positive';
}

function scopeBadgeLabel(line: OverviewLine): string {
  if (isAllMonths(line.months)) return 'Tous les mois';
  return line.months.length === 1 ? 'Ce mois' : `${line.months.length} mois`;
}

function scopeTitle(line: OverviewLine): string {
  if (isAllMonths(line.months) || line.months.length === 1) return '';
  return ` title="${escapeAttr(line.months.map((m) => MONTH_NAMES_FR[m]).join(', '))}"`;
}

const EDIT_AMOUNT_ITEM = '<button type="button" slot="items" data-action="edit-amount">Modifier le montant</button>';

function lineMenuItems(line: OverviewLine): string {
  if (line.origin === 'annual') return EDIT_AMOUNT_ITEM;
  if (line.origin === 'template') {
    return `${EDIT_AMOUNT_ITEM}
          <button type="button" slot="items" data-action="exclude-all">Exclure de tous les mois</button>`;
  }
  if (line.months.length === 1) {
    return `${EDIT_AMOUNT_ITEM}
          <hr slot="items" class="dropdown-menu-separator" aria-hidden="true" />
          <button type="button" slot="items" data-action="remove" data-variant="danger">Retirer</button>`;
  }
  return `${EDIT_AMOUNT_ITEM}
          <button type="button" slot="items" data-action="exclude-all">Exclure de tous les mois</button>
          <hr slot="items" class="dropdown-menu-separator" aria-hidden="true" />
          <button type="button" slot="items" data-action="remove-month" data-variant="danger">Retirer de ce mois</button>
          <button type="button" slot="items" data-action="remove" data-variant="danger">Retirer de tous les mois</button>`;
}

function contentOf(simulation: OverviewSimulationView): OverviewSimulation {
  const { name, salary, templateName, lines, exclusions } = simulation;
  return { name, salary, templateName, lines, exclusions };
}

const SAVED_MESSAGES: Partial<Record<OverviewSimulationWriteAction, string>> = {
  create: 'Simulation sauvegardée',
  update: 'Simulation mise à jour',
};

function linesTotal(lines: OverviewLine[]): number {
  return lines.reduce((sum, l) => (l.included ? sum + l.amount : sum), 0);
}

export class BuddjScreenOverview extends HTMLElement {
  static readonly tagName = 'buddj-screen-overview';

  private _store?: OverviewSimulationsStore;
  /** null : nouvelle simulation, pas encore enregistrée. */
  private _simulationId: string | null = null;
  private _navigateToPath: ((path: string) => void) | null = null;
  private _replacePath: ((path: string) => void) | null = null;
  private _setLeaveGuard: ((guard: LeaveGuard | null) => void) | null = null;
  /** Écriture demandée par cet écran, pour ne réagir qu’à ses propres retours. */
  private _pendingWrite: OverviewSimulationWriteAction | null = null;
  /** Emoji du nom, gardé à part pendant que le texte est vide. */
  private _nameIcon = splitSimulationName('').icon;
  /** Dernière version enregistrée (pour un brouillon, la copie de départ). */
  private _saved: OverviewSimulation | null = null;
  private _simulation: OverviewSimulation | null = null;
  /** Onglet affiché par mois (charges par défaut), conservé entre les re-renders. */
  private _activeTabByMonth = new Map<number, OverviewLineKind>();

  init({
    overviewSimulationsStore,
    simulationId,
    navigateToPath,
    replacePath,
    setLeaveGuard,
  }: {
    overviewSimulationsStore: OverviewSimulationsStore;
    simulationId: string | null;
    navigateToPath: (path: string) => void;
    replacePath: (path: string) => void;
    setLeaveGuard: (guard: LeaveGuard | null) => void;
  }): void {
    this._store = overviewSimulationsStore;
    this._simulationId = simulationId;
    this._navigateToPath = navigateToPath;
    this._replacePath = replacePath;
    this._setLeaveGuard = setLeaveGuard;
  }

  connectedCallback(): void {
    const store = this._store;
    if (!store || this.querySelector('#overview')) return;

    this._renderShell();
    this._attachListeners();
    store.addEventListener('overviewSimulationsStateUpdated', this._onStore);
    store.addEventListener('overviewSimulationSaved', this._onSaved);
    store.addEventListener('overviewSimulationFailed', this._onFailed);
    window.addEventListener('beforeunload', this._onBeforeUnload);
    if (this._simulationId === null) store.emitAction('loadOverviewDraft');
    else if (store.getState().simulations === null) store.emitAction('loadOverviewSimulations');
    this._ensureSimulation();
    this._render();
  }

  disconnectedCallback(): void {
    this._store?.removeEventListener('overviewSimulationsStateUpdated', this._onStore);
    this._store?.removeEventListener('overviewSimulationSaved', this._onSaved);
    this._store?.removeEventListener('overviewSimulationFailed', this._onFailed);
    window.removeEventListener('beforeunload', this._onBeforeUnload);
    this._setLeaveGuard?.(null);
  }

  /** Fermeture ou rechargement de l’onglet : le navigateur demande confirmation. */
  private _onBeforeUnload = (e: BeforeUnloadEvent): void => {
    if (!this._hasChanges()) return;
    e.preventDefault();
    e.returnValue = '';
  };

  private _confirmLeave: LeaveGuard = (proceed) => {
    const modal = document.getElementById('delete-confirm-modal') as BuddjConfirmModalElement | null;
    if (!modal) {
      proceed();
      return;
    }
    modal.show({
      title: 'Attention, vous allez perdre vos modifications',
      description:
        this._simulationId === null
          ? 'Cette simulation n’est pas sauvegardée.'
          : 'Les modifications faites depuis la dernière mise à jour ne sont pas enregistrées.',
      cancelLabel: 'Rester',
      confirmLabel: 'Quitter sans enregistrer',
      onConfirm: proceed,
      onCancel: () => {},
    });
  };

  /** La garde de sortie n’est posée que s’il y a quelque chose à perdre. */
  private _syncLeaveGuard(): void {
    this._setLeaveGuard?.(this._hasChanges() ? this._confirmLeave : null);
  }

  private _onSaved = (e: Event): void => {
    const detail = (e as CustomEvent<OverviewSimulationSaved>).detail;
    if (!detail?.simulation || detail.action !== this._pendingWrite) return;
    this._pendingWrite = null;
    const message = SAVED_MESSAGES[detail.action];
    if (message) getToast()?.show({ message });
    this._saved = contentOf(detail.simulation);
    this._simulation = this._saved;
    this._syncLeaveGuard();
    if (detail.action === 'create') {
      this._replacePath?.(`/overview/${encodeURIComponent(detail.simulation.id)}`);
      return;
    }
    this._syncNameInput();
    this._render();
  };

  private _onFailed = (e: Event): void => {
    const detail = (e as CustomEvent<OverviewSimulationFailed>).detail;
    if (!detail || detail.action !== this._pendingWrite) return;
    this._pendingWrite = null;
    const fallback = detail.action === 'create' ? 'Impossible de sauvegarder la simulation' : 'Impossible de mettre à jour la simulation';
    getToast()?.show({ message: detail.message || fallback, variant: 'error', durationMs: 3500 });
  };

  /** Nouvelle simulation : demande son nom. Simulation enregistrée : envoie le contenu en cours. */
  private _save(): void {
    const store = this._store;
    const simulation = this._simulation;
    if (!store || !simulation || this._pendingWrite) return;
    if (this._simulationId === null) {
      const drawer = document.getElementById('overview-simulation-name-drawer') as BuddjOverviewSimulationNameDrawerElement | null;
      drawer?.open({
        onValidate: (name) => {
          this._pendingWrite = 'create';
          store.emitAction('createOverviewSimulation', { simulation: setOverviewName(simulation, name) });
        },
      });
      return;
    }
    if (!this._hasChanges() || !simulation.name.trim()) return;
    this._pendingWrite = 'update';
    store.emitAction('updateOverviewSimulation', { id: this._simulationId, simulation });
  }

  /** Le champ montre le texte du nom, l’emoji est sur le bouton à côté. */
  private _syncNameInput(): void {
    if (!this._simulation) return;
    const { icon, text } = splitSimulationName(this._simulation.name);
    this._nameIcon = icon;
    const input = this.querySelector<HTMLInputElement>('[data-overview-name]');
    if (input) input.value = text;
    const emojiBtn = this.querySelector('[data-overview-name-emoji]');
    if (emojiBtn) emojiBtn.textContent = icon;
  }

  private _setNameFromFields(): void {
    const text = this.querySelector<HTMLInputElement>('[data-overview-name]')?.value ?? '';
    this._updateSimulation((simulation) => setOverviewName(simulation, composeSimulationName({ icon: this._nameIcon, text })));
  }

  private _openNameEmojiPicker(): void {
    const picker = document.getElementById('emoji-picker-drawer') as BuddjEmojiPickerDrawerElement | null;
    picker?.open({
      defaultEmoji: this._nameIcon,
      onSelect: (emoji: string) => {
        this._nameIcon = emoji;
        const emojiBtn = this.querySelector('[data-overview-name-emoji]');
        if (emojiBtn) emojiBtn.textContent = emoji;
        this._setNameFromFields();
      },
    });
  }

  private _onStore = (): void => {
    this._ensureSimulation();
    this._render();
  };

  /** Prend le brouillon ou la simulation enregistrée dès qu’ils sont chargés. */
  private _ensureSimulation(): void {
    const store = this._store;
    if (this._simulation || !store) return;
    const state = store.getState();
    if (this._simulationId === null) {
      if (state.isDraftLoading || !state.draft) return;
      this._saved = state.draft;
    } else {
      if (state.isLoading || state.simulations === null) return;
      const found = store.getSimulationById(this._simulationId);
      if (!found) {
        getToast()?.show({ message: 'Cette simulation n’existe plus', variant: 'error', durationMs: 3500 });
        this._navigateToPath?.('/overview');
        return;
      }
      this._saved = {
        name: found.name,
        salary: found.salary,
        templateName: found.templateName,
        lines: found.lines,
        exclusions: found.exclusions,
      };
    }
    this._simulation = this._saved;
    this._syncNameInput();
  }

  /** Quelque chose a changé depuis la dernière version enregistrée. */
  private _hasChanges(): boolean {
    if (!this._simulation || !this._saved) return false;
    return hasOverviewChanges({ current: this._simulation, saved: this._saved });
  }

  private _setSimulation(simulation: OverviewSimulation): void {
    this._simulation = simulation;
    this._render();
  }

  private _updateSimulation(change: (simulation: OverviewSimulation) => OverviewSimulation): void {
    if (this._simulation) this._setSimulation(change(this._simulation));
  }

  private _renderShell(): void {
    const main = document.createElement('main');
    main.id = 'overview';
    main.className = 'screen screen--overview';
    main.innerHTML = `
      <div class="screen-sticky-header-wrap annual-outflows-sticky-wrap overview-sticky-wrap">
        <header class="new-month-header annual-outflows-header overview-header">
          <a href="/overview" class="overview-back-link">← Toutes les simulations</a>
          <div class="annual-outflows-header-row overview-header-row">
            <h1 class="new-month-title">Vue d'ensemble</h1>
            <buddj-toggle-all target-selector="details.overview-month" title-expand="Déplier tous les mois" title-collapse="Replier tous les mois"></buddj-toggle-all>
          </div>
        </header>
        <nav class="overview-strip" aria-label="Soldes par mois"></nav>
      </div>
      <div class="overview-scroll">
        <div class="overview-summary">
          <div class="overview-summary-row overview-name-row" data-overview-name-row hidden>
            <span class="new-month-projected-label">Nom</span>
            <div class="charge-add-drawer-label-row overview-name-fields">
              <button type="button" class="charge-add-emoji-btn" data-overview-name-emoji aria-label="Choisir l’emoji de la simulation"></button>
              <input type="text" class="charge-add-drawer-input overview-name-input" data-overview-name aria-label="Nom de la simulation" autocomplete="off">
            </div>
          </div>
          <div class="overview-summary-row overview-salary-row">
            <span class="new-month-projected-label">Salaire</span>
            <button type="button" class="overview-salary-btn" data-overview-salary aria-label="Salaire (ouvrir la calculatrice)"></button>
          </div>
          <div class="overview-summary-row overview-annual-row" data-overview-annual-sticky>
            <span class="new-month-projected-label">Bilan annuel</span>
            <div class="new-month-projected-sticky-end">
              <span role="status" aria-label="Bilan annuel" data-overview-annual-balance></span>
              <button type="button" class="btn projected-simulation-end" data-end-projected-simulation hidden aria-label="Annuler les modifications" title="Annuler les modifications">${PROJECTED_SIMULATION_RESET_ICON_SVG}</button>
            </div>
          </div>
          <div class="overview-save-row">
            <button type="button" class="btn overview-save-btn" data-overview-save hidden></button>
          </div>
        </div>
        <p class="annual-outflows-loading overview-loading" hidden>Chargement…</p>
        <p class="annual-outflows-error overview-error" role="alert" hidden></p>
        <div class="overview-no-default" hidden>
          <p class="overview-no-default-message">Aucun template par défaut : seules les sorties annuelles sont comptées.</p>
          <a href="/templates" class="months-empty-placeholder__cta">Définir un template par défaut</a>
        </div>
        <section class="annual-outflows-sections overview-sections" aria-label="Mois de l’année"></section>
        <div class="overview-save-row overview-save-row--bottom">
          <button type="button" class="btn overview-save-btn" data-overview-save hidden></button>
        </div>
      </div>
    `;
    this.appendChild(main);
  }

  private _attachListeners(): void {
    this.addEventListener('click', (e) => {
      const target = e.target as Element;
      if (target.closest('[data-overview-salary]')) {
        this._openSalaryCalculator();
        return;
      }
      if (target.closest('[data-end-projected-simulation]')) {
        e.preventDefault();
        if (this._saved) {
          this._setSimulation(this._saved);
          this._syncNameInput();
        }
        return;
      }
      if (target.closest('[data-overview-name-emoji]')) {
        this._openNameEmojiPicker();
        return;
      }
      if (target.closest('[data-overview-save]')) {
        this._save();
        return;
      }
      const tab = target.closest<HTMLElement>('[data-overview-tab]');
      if (tab) {
        this._selectTab({
          monthIndex: Number(tab.dataset.overviewMonth),
          kind: tab.dataset.overviewTab as OverviewLineKind,
        });
        return;
      }
      const stripButton = target.closest<HTMLElement>('[data-overview-strip-month]');
      if (stripButton) {
        this._focusMonth(Number(stripButton.dataset.overviewStripMonth));
        return;
      }
      const addButton = target.closest<HTMLElement>('[data-overview-sim-add]');
      if (addButton) {
        const kind = addButton.dataset.overviewSimAdd as OverviewLineKind;
        this._openSimulationDrawer({ kind, monthIndex: Number(addButton.dataset.overviewMonth) });
      }
    });

    this.addEventListener('input', (e) => {
      const input = e.target;
      if (!(input instanceof HTMLInputElement) || !input.hasAttribute('data-overview-name')) return;
      this._setNameFromFields();
    });

    this.addEventListener('change', (e) => {
      const input = e.target;
      const lineId = input instanceof HTMLInputElement ? input.dataset.overviewLineId : undefined;
      if (!(input instanceof HTMLInputElement) || !lineId) return;
      this._updateSimulation((simulation) =>
        setLineExcluded(simulation, { lineId, month: Number(input.dataset.overviewMonth), excluded: input.checked }),
      );
    });

    this.addEventListener('buddj-dropdown-action', (e) => {
      const dropdown = e.target as HTMLElement;
      const lineId = dropdown.dataset.overviewLineId;
      if (!lineId) return;
      e.stopPropagation();
      const actionId = (e as CustomEvent<{ actionId: string }>).detail?.actionId;
      if (actionId === 'edit-amount') {
        this._openAmountDrawer({ lineId, monthIndex: Number(dropdown.dataset.overviewMonth) });
      } else if (actionId === 'exclude-all') {
        this._updateSimulation((simulation) => excludeFromAllMonths(simulation, { lineId }));
      } else if (actionId === 'remove') {
        this._updateSimulation((simulation) => removeLine(simulation, { lineId }));
        getToast()?.show({ message: 'Ligne retirée' });
      } else if (actionId === 'remove-month') {
        const month = Number(dropdown.dataset.overviewMonth);
        this._updateSimulation((simulation) => removeLineFromMonth(simulation, { lineId, month }));
        getToast()?.show({ message: 'Ligne retirée de ce mois' });
      }
    });
  }

  private _openSalaryCalculator(): void {
    const calculator = document.getElementById('calculator-drawer') as BuddjCalculatorDrawerElement | null;
    const salary = this._simulation?.salary ?? 0;
    calculator?.open({
      title: 'Salaire',
      initialValue: formatEuros(salary),
      startWithInitialValue: salary > 0,
      onValidate: (value: string) => {
        this._updateSimulation((simulation) => setOverviewSalary(simulation, parseEurosToNumber(value)));
      },
      onCancel: () => {},
    });
  }

  private _openSimulationDrawer({ kind, monthIndex }: { kind: OverviewLineKind; monthIndex: number }): void {
    const drawer = document.getElementById('overview-simulation-add-drawer') as BuddjOverviewSimulationAddDrawerElement | null;
    drawer?.open({
      kind,
      monthIndex,
      onSubmit: ({ label, emoji, amount, months }) => {
        this._updateSimulation((simulation) =>
          addLine(simulation, { kind, label: `${emoji || DEFAULT_ICON} ${label}`, amount, months }),
        );
      },
    });
  }

  private _openAmountDrawer({ lineId, monthIndex }: { lineId: string; monthIndex: number }): void {
    const line = this._simulation?.lines.find((l) => l.id === lineId);
    if (!line) return;
    const drawer = document.getElementById('overview-amount-edit-drawer') as BuddjOverviewAmountEditDrawerElement | null;
    drawer?.open({
      label: splitLeadingEmoji({ label: line.label, defaultIcon: DEFAULT_ICON }).text,
      monthIndex,
      months: line.months,
      amount: lineAmountForMonth(line, monthIndex),
      onSubmit: ({ amount, months }) => {
        this._updateSimulation((simulation) => setLineAmount(simulation, { lineId, amount, months }));
        getToast()?.show({ message: 'Montant modifié' });
      },
    });
  }

  private _selectTab({ monthIndex, kind }: { monthIndex: number; kind: OverviewLineKind }): void {
    this._activeTabByMonth.set(monthIndex, kind);
    const details = this.querySelector(`details.overview-month[data-month-index="${monthIndex}"]`);
    if (!details) return;
    details.querySelectorAll<HTMLElement>('[data-overview-tab]').forEach((t) => {
      const active = t.dataset.overviewTab === kind;
      t.classList.toggle('template-detail-tab--active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    details.querySelectorAll<HTMLElement>('[data-overview-panel]').forEach((panel) => {
      const active = panel.dataset.overviewPanel === kind;
      panel.hidden = !active;
      panel.classList.toggle('template-detail-panel--hidden', !active);
    });
  }

  private _focusMonth(monthIndex: number): void {
    const details = this.querySelector<HTMLDetailsElement>(`details.overview-month[data-month-index="${monthIndex}"]`);
    if (!details) return;
    details.open = true;
    details.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }

  private _render(): void {
    const store = this._store;
    const main = this.querySelector('#overview');
    if (!store || !main) return;

    const state = store.getState();
    const isNew = this._simulationId === null;
    const isLoading = isNew ? state.isDraftLoading : state.isLoading;
    const errorMessage = isNew ? state.draftErrorMessage : state.loadErrorMessage;
    const simulation = this._simulation;

    const loadingEl = main.querySelector<HTMLElement>('.overview-loading');
    if (loadingEl) loadingEl.hidden = !isLoading;
    const errorEl = main.querySelector<HTMLElement>('.overview-error');
    if (errorEl) {
      errorEl.hidden = !errorMessage || isLoading;
      errorEl.textContent = errorMessage ?? '';
    }
    const noDefaultEl = main.querySelector<HTMLElement>('.overview-no-default');
    if (noDefaultEl) noDefaultEl.hidden = !simulation || simulation.templateName !== null;
    if (!simulation) return;

    const projection = projectOverview({ simulation });
    const simulating = this._hasChanges();
    this._syncLeaveGuard();

    const salaryBtn = main.querySelector('[data-overview-salary]');
    if (salaryBtn) salaryBtn.textContent = formatEuros(simulation.salary);
    main.querySelector('[data-overview-annual-sticky]')?.classList.toggle('new-month-projected-sticky--simulating', simulating);
    const annualEl = main.querySelector('[data-overview-annual-balance]');
    if (annualEl) {
      annualEl.className = `new-month-projected ${balanceClass(projection.annualBalance)}${simulating ? ' new-month-projected--simulating' : ''}`;
      annualEl.textContent = formatSignedEuros(projection.annualBalance);
    }
    const endBtn = main.querySelector<HTMLElement>('[data-end-projected-simulation]');
    if (endBtn) endBtn.hidden = !simulating;
    const nameRow = main.querySelector<HTMLElement>('[data-overview-name-row]');
    if (nameRow) nameRow.hidden = isNew;
    main.querySelectorAll<HTMLButtonElement>('[data-overview-save]').forEach((saveBtn) => {
      saveBtn.hidden = false;
      saveBtn.textContent = isNew ? 'Sauvegarder la simulation' : 'Mettre à jour la simulation';
      saveBtn.disabled = state.busy || (!isNew && (!simulating || simulation.name.trim() === ''));
    });

    const strip = main.querySelector('.overview-strip');
    if (strip) {
      strip.innerHTML = projection.months
        .map((m) => {
          const monthName = MONTH_NAMES[m.monthIndex]!;
          return `<button type="button" class="overview-strip-month ${balanceClass(m.balance)}" data-overview-strip-month="${m.monthIndex}" aria-label="${escapeAttr(`${monthName} : ${formatSignedEuros(m.balance)}`)}">
            <span class="overview-strip-month-name" aria-hidden="true">${MONTH_SHORT_NAMES[m.monthIndex]}</span>
            <span class="overview-strip-month-balance" aria-hidden="true">${escapeHtml(formatSignedShort(m.balance))}</span>
          </button>`;
        })
        .join('');
    }

    const sections = main.querySelector('.overview-sections');
    if (!sections) return;
    if (errorMessage && !isLoading) {
      sections.innerHTML = '';
      return;
    }
    const openMonths = new Set<string>();
    sections.querySelectorAll<HTMLDetailsElement>('details.overview-month').forEach((d) => {
      if (d.open && d.dataset.monthIndex) openMonths.add(d.dataset.monthIndex);
    });
    sections.innerHTML = projection.months
      .map((m) => this._monthHtml({ month: m, templateName: simulation.templateName, open: openMonths.has(String(m.monthIndex)) }))
      .join('');
  }

  private _monthHtml({
    month,
    templateName,
    open,
  }: {
    month: OverviewMonth;
    templateName: string | null;
    open: boolean;
  }): string {
    const monthName = MONTH_NAMES[month.monthIndex]!;
    const activeTab = this._activeTabByMonth.get(month.monthIndex) ?? 'charge';
    const tabs = (['charge', 'budget'] as const)
      .map((kind) => {
        const active = kind === activeTab;
        return `<button type="button" class="template-detail-tab${active ? ' template-detail-tab--active' : ''}" role="tab" id="overview-tab-${month.monthIndex}-${kind}" aria-controls="overview-panel-${month.monthIndex}-${kind}" aria-selected="${active ? 'true' : 'false'}" data-overview-tab="${kind}" data-overview-month="${month.monthIndex}">${TAB_LABELS[kind]}</button>`;
      })
      .join('');
    const panels = (['charge', 'budget'] as const)
      .map((kind) => {
        const active = kind === activeTab;
        return `<div class="template-detail-panel overview-panel${active ? '' : ' template-detail-panel--hidden'}" role="tabpanel" id="overview-panel-${month.monthIndex}-${kind}" aria-labelledby="overview-tab-${month.monthIndex}-${kind}" data-overview-panel="${kind}"${active ? '' : ' hidden'}>
          ${this._panelHtml({ month, kind, templateName })}
        </div>`;
      })
      .join('');
    return `
      <details class="overview-month annual-outflows-month" data-month-index="${month.monthIndex}" aria-label="${escapeAttr(monthName)}"${open ? ' open' : ''}>
        <summary class="annual-outflows-month-summary">
          <span class="annual-outflows-month-toggle" aria-hidden="true">▼</span>
          <div class="annual-outflows-month-summary-inner">
            <div class="annual-outflows-month-summary-row annual-outflows-month-summary-row--title">${escapeHtml(monthName)}</div>
            <div class="annual-outflows-month-summary-row annual-outflows-month-summary-row--recap">
              <span>Sorties <span role="status" aria-label="${escapeAttr(`Total des sorties de ${monthName}`)}">${escapeHtml(formatEuros(month.total))}</span></span>
              <span class="annual-outflows-recap-sep" aria-hidden="true"></span>
              <span>Solde <span role="status" aria-label="${escapeAttr(`Solde de ${monthName}`)}" class="${balanceClass(month.balance)}">${escapeHtml(formatSignedEuros(month.balance))}</span></span>
            </div>
          </div>
        </summary>
        <div class="annual-outflows-month-content overview-month-content">
          <div class="overview-tabs" role="tablist" aria-label="${escapeAttr(`Charges ou budgets de ${monthName}`)}">${tabs}</div>
          ${panels}
        </div>
      </details>
    `;
  }

  private _panelHtml({
    month,
    kind,
    templateName,
  }: {
    month: OverviewMonth;
    kind: OverviewLineKind;
    templateName: string | null;
  }): string {
    const isCharge = kind === 'charge';
    const linesOf = (origin: OverviewLineOrigin): OverviewLine[] =>
      month.lines.filter((l) => l.kind === kind && l.origin === origin);
    const templateBlock =
      templateName !== null
        ? this._blockHtml({
            title: `Template « ${splitLeadingEmoji({ label: templateName, defaultIcon: '' }).text} »`,
            month,
            lines: linesOf('template'),
          })
        : '';
    const annualBlock = this._blockHtml({ title: 'Annuels', month, lines: linesOf('annual') });
    const simulatedBlock = this._blockHtml({
      title: 'Lignes ajoutées',
      month,
      lines: linesOf('added'),
      extraClass: 'overview-block--simulated',
    });
    const addLabel = isCharge ? 'Ajouter une charge' : 'Ajouter un budget';
    const empty =
      templateBlock + annualBlock + simulatedBlock === ''
        ? `<p class="overview-empty">${isCharge ? 'Aucune charge ce mois-ci' : 'Aucun budget ce mois-ci'}</p>`
        : '';
    const addButton = `<div class="overview-month-actions">
        <buddj-btn-add label="${addLabel}" title="${addLabel}" data-overview-sim-add="${kind}" data-overview-month="${month.monthIndex}"></buddj-btn-add>
      </div>`;
    return `
      ${addButton}
      ${templateBlock}
      ${annualBlock}
      ${simulatedBlock}
      ${empty}
      ${addButton}
    `;
  }

  private _blockHtml({
    title,
    month,
    lines,
    extraClass = '',
  }: {
    title: string;
    month: OverviewMonth;
    lines: OverviewLine[];
    extraClass?: string;
  }): string {
    if (lines.length === 0) return '';
    const recap = `${lines.length} · ${formatEuros(linesTotal(lines))}`;
    return `
      <section class="overview-block ${extraClass}">
        <div class="overview-block-header">
          <h3 class="overview-block-title">${escapeHtml(title)}</h3>
          <span class="overview-block-recap">${escapeHtml(recap)}</span>
        </div>
        <ul class="overview-list">${lines.map((l) => this._lineHtml({ month, line: l })).join('')}</ul>
      </section>
    `;
  }

  private _lineHtml({ month, line }: { month: OverviewMonth; line: OverviewLine }): string {
    const { icon, text } = splitLeadingEmoji({ label: line.label, defaultIcon: DEFAULT_ICON });
    const checkboxId = `overview-cb-${month.monthIndex}-${line.id}`.replace(/[^\w-]/g, '_');
    const dataAttrs = `data-overview-month="${month.monthIndex}" data-overview-line-id="${escapeAttr(line.id)}"`;
    const scopeBadge =
      line.origin === 'added'
        ? `<span class="overview-scope-badge" slot="actions"${scopeTitle(line)}>${escapeHtml(scopeBadgeLabel(line))}</span>`
        : '';
    const amountBadge = line.hasMonthAmount
      ? '<span class="overview-scope-badge overview-amount-badge" slot="actions" title="Montant propre à ce mois">Modifié</span>'
      : '';
    const menu = `<buddj-actions-dropdown class="line-actions-menu" slot="actions" position="right" ${dataAttrs}>
          <button type="button" class="btn btn-menu-dots" slot="trigger" title="${escapeAttr(`Actions sur « ${text} »`)}" aria-label="${escapeAttr(`Actions sur « ${text} »`)}">⋮</button>
          ${lineMenuItems(line)}
        </buddj-actions-dropdown>`;
    return `<li class="overview-list__row">
      <buddj-line-item class="overview-row overview-row--${line.kind}" checkable-for="${checkboxId}" icon="${escapeAttr(icon)}" label="${escapeAttr(text)}" amount="${line.amount}">
        <input type="checkbox" slot="prefix" id="${checkboxId}" class="charge-taken" ${dataAttrs} aria-label="${escapeAttr(`Exclure « ${text} » du mois`)}" title="Exclure du total projeté"${line.included ? '' : ' checked'} />
        ${amountBadge}${scopeBadge}${menu}
      </buddj-line-item>
    </li>`;
  }
}

customElements.define(BuddjScreenOverview.tagName, BuddjScreenOverview);
