/**
 * Écran « Vue d’ensemble » : liste des simulations enregistrées, la plus récente en premier.
 * On en commence une nouvelle, on en ouvre une, ou on la supprime après confirmation.
 */
import type {
  OverviewSimulationFailed,
  OverviewSimulationSaved,
  OverviewSimulationsStore,
} from '../../application/overview/overview-simulations-store.js';
import { escapeAttr } from '../../shared/escape.js';
import { splitSimulationName } from '../../shared/overview-simulation-name.js';
import { getToast } from '../atoms/buddj-toast.js';
import type { BuddjConfirmModalElement } from '../molecules/buddj-confirm-modal.js';

export class BuddjScreenOverviewSimulations extends HTMLElement {
  static readonly tagName = 'buddj-screen-overview-simulations';

  private _store?: OverviewSimulationsStore;
  private _navigateToPath: ((path: string) => void) | null = null;

  init({
    overviewSimulationsStore,
    navigateToPath,
  }: {
    overviewSimulationsStore: OverviewSimulationsStore;
    navigateToPath: (path: string) => void;
  }): void {
    this._store = overviewSimulationsStore;
    this._navigateToPath = navigateToPath;
  }

  connectedCallback(): void {
    const store = this._store;
    if (!store || this.querySelector('#overview-simulations')) return;
    this._renderShell();
    store.addEventListener('overviewSimulationsStateUpdated', this._onStore);
    store.addEventListener('overviewSimulationSaved', this._onSaved);
    store.addEventListener('overviewSimulationFailed', this._onFailed);
    this.addEventListener('buddj-dropdown-action', this._onMenuAction);
    this.querySelector('[data-overview-simulations-items]')?.addEventListener('click', this._keepMenuClicksOnPage);
    this.querySelector('[data-overview-simulation-new]')?.addEventListener('click', this._onNewClick);
    store.emitAction('loadOverviewSimulations');
    this._sync();
  }

  disconnectedCallback(): void {
    this._store?.removeEventListener('overviewSimulationsStateUpdated', this._onStore);
    this._store?.removeEventListener('overviewSimulationSaved', this._onSaved);
    this._store?.removeEventListener('overviewSimulationFailed', this._onFailed);
  }

  private _onStore = (): void => {
    this._sync();
  };

  private _onNewClick = (): void => {
    this._navigateToPath?.('/overview/new');
  };

  /** Le menu ⋮ est dans le lien de la ligne : un clic dans le menu ne doit pas ouvrir la simulation. */
  private _keepMenuClicksOnPage = (e: Event): void => {
    if ((e.target as Element | null)?.closest?.('buddj-actions-dropdown')) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  private _onMenuAction = (e: Event): void => {
    const dropdown = (e.target as Element | null)?.closest?.('buddj-actions-dropdown');
    if (dropdown?.getAttribute('data-dropdown-role') !== 'overview-simulation' || !this._store) return;
    const { actionId, targetId } = (e as CustomEvent<{ actionId: string; targetId: string }>).detail ?? {};
    if (!targetId) return;
    if (actionId === 'duplicate') {
      this._store.emitAction('duplicateOverviewSimulation', { id: targetId });
      return;
    }
    if (actionId !== 'delete') return;
    const simulation = this._store.getSimulationById(targetId);
    if (!simulation) return;
    const modal = document.getElementById('delete-confirm-modal') as BuddjConfirmModalElement | null;
    modal?.show({
      title: `Supprimer la simulation « ${splitSimulationName(simulation.name).text} » ?`,
      description: 'Elle disparaît pour de bon. Le template et les sorties annuelles ne changent pas.',
      confirmLabel: 'Supprimer',
      onConfirm: () => this._store?.emitAction('deleteOverviewSimulation', { id: targetId }),
      onCancel: () => {},
    });
  };

  private _onSaved = (e: Event): void => {
    const action = (e as CustomEvent<OverviewSimulationSaved>).detail?.action;
    if (action === 'delete') getToast()?.show({ message: 'Simulation supprimée' });
    else if (action === 'duplicate') getToast()?.show({ message: 'Simulation dupliquée' });
  };

  private _onFailed = (e: Event): void => {
    const detail = (e as CustomEvent<OverviewSimulationFailed>).detail;
    const fallback =
      detail?.action === 'delete'
        ? 'Impossible de supprimer la simulation'
        : detail?.action === 'duplicate'
          ? 'Impossible de dupliquer la simulation'
          : null;
    if (!detail || !fallback) return;
    getToast()?.show({ message: detail.message || fallback, variant: 'error', durationMs: 3500 });
  };

  private _renderShell(): void {
    const main = document.createElement('main');
    main.id = 'overview-simulations';
    main.className = 'screen screen--overview-simulations';
    main.innerHTML = `
      <div class="screen-sticky-header-wrap templates-sticky-wrap">
        <header class="screen-header">
          <div class="screen-title-with-info"><h1 class="title">Simulations</h1><buddj-screen-info topic="overview-simulations"></buddj-screen-info></div>
        </header>
      </div>
      <p class="templates-loading overview-simulations-loading" hidden>Chargement…</p>
      <p class="templates-error overview-simulations-error" role="alert" hidden></p>
      <section class="templates-list-wrap" aria-label="Simulations enregistrées">
        <button type="button" class="btn btn-add-row overview-simulations-add" data-overview-simulation-new>+ Commencer une nouvelle simulation</button>
        <div class="templates-list-items" data-overview-simulations-items></div>
      </section>
    `;
    this.appendChild(main);
  }

  private _sync(): void {
    const store = this._store;
    const main = this.querySelector('#overview-simulations');
    if (!store || !main) return;
    const { simulations, isLoading, loadErrorMessage, busy } = store.getState();

    const loadingEl = main.querySelector<HTMLElement>('.overview-simulations-loading');
    if (loadingEl) loadingEl.hidden = !isLoading;
    const errorEl = main.querySelector<HTMLElement>('.overview-simulations-error');
    if (errorEl) {
      errorEl.hidden = !loadErrorMessage || isLoading;
      errorEl.textContent = loadErrorMessage ?? '';
    }
    const wrap = main.querySelector('[data-overview-simulations-items]');
    if (!wrap) return;
    if (loadErrorMessage || simulations === null) {
      wrap.innerHTML = '';
      return;
    }
    if (simulations.length === 0) {
      wrap.innerHTML = '<p class="templates-empty">Aucune simulation pour l’instant.</p>';
      return;
    }
    wrap.innerHTML = '';
    for (const simulation of simulations) {
      const link = document.createElement('a');
      link.href = `/overview/${encodeURIComponent(simulation.id)}`;
      link.className = 'template-list-item';
      const { icon, text } = splitSimulationName(simulation.name);
      const lineItem = document.createElement('buddj-line-item');
      lineItem.setAttribute('icon', icon);
      lineItem.setAttribute('label', text);
      lineItem.setAttribute('hide-amount', '');
      lineItem.appendChild(this._itemMenu({ id: simulation.id, name: text, busy }));
      link.appendChild(lineItem);
      wrap.appendChild(link);
    }
  }

  private _itemMenu({ id, name, busy }: { id: string; name: string; busy: boolean }): HTMLElement {
    const dropdown = document.createElement('buddj-actions-dropdown');
    dropdown.className = 'line-actions-menu';
    dropdown.slot = 'actions';
    dropdown.setAttribute('position', 'right');
    dropdown.setAttribute('target-id', id);
    dropdown.setAttribute('data-dropdown-role', 'overview-simulation');
    const title = escapeAttr(`Actions sur « ${name} »`);
    dropdown.innerHTML = `
      <button type="button" class="btn btn-menu-dots" slot="trigger" title="${title}" aria-label="${title}"${busy ? ' disabled' : ''}>⋮</button>
      <button type="button" slot="items" data-action="duplicate">Dupliquer</button>
      <hr slot="items" class="dropdown-menu-separator" aria-hidden="true" />
      <button type="button" slot="items" data-action="delete" data-variant="danger">Supprimer</button>
    `;
    return dropdown;
  }
}

customElements.define(BuddjScreenOverviewSimulations.tagName, BuddjScreenOverviewSimulations);
