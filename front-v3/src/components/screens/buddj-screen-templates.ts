/**
 * Écran Liste des templates : données depuis TemplatesStore (GET /months/template).
 */
import type { TemplatesStore } from '../../application/template/templates-store.js';
import { sortTemplatesByName } from '../../application/template/template-order.js';
import { splitLeadingEmoji } from '../../shared/emoji-label.js';
import { escapeAttr } from '../../shared/escape.js';
import { getToast } from '../atoms/buddj-toast.js';
import { confirmTemplateDeletion, showNoDefaultTemplateModal } from '../../shared/template-dialogs.js';

const DEFAULT_TEMPLATE_EMOJI = '📆';

export class BuddjScreenTemplates extends HTMLElement {
  static readonly tagName = 'buddj-screen-templates';

  private _store?: TemplatesStore;
  private _navigateToPath: ((path: string) => void) | null = null;

  init({
    templatesStore,
    navigateToPath,
  }: {
    templatesStore: TemplatesStore;
    navigateToPath?: (path: string) => void;
  }): void {
    this._store = templatesStore;
    this._navigateToPath = navigateToPath ?? null;
  }

  connectedCallback(): void {
    if (this.querySelector('#templates')) return;
    const store = this._store;
    if (!store) return;

    this._renderShell();
    store.addEventListener('templatesStateUpdated', this._onStore);
    store.addEventListener('templateCreateLoading', this._onCreateLoading);
    store.addEventListener('templateCreateLoaded', this._onCreateLoaded);
    store.addEventListener('templateCreateFailed', this._onCreateFailed);
    store.addEventListener('templateDuplicateLoaded', this._onDuplicated);
    store.addEventListener('templateDuplicateFailed', this._onMutationFailed);
    store.addEventListener('templateDeleteLoaded', this._onDeleted);
    store.addEventListener('templateDeleteFailed', this._onMutationFailed);
    store.addEventListener('defaultTemplateCleared', this._onDefaultCleared);
    this.addEventListener('buddj-dropdown-action', this._onMenuAction);
    this.querySelector('[data-templates-items]')?.addEventListener('click', this._keepMenuClicksOnPage);
    this.querySelector('[data-templates-create]')?.addEventListener('click', this._onCreateClick);
    store.emitAction('loadTemplates');
    this._syncFromStore();
  }

  disconnectedCallback(): void {
    this._store?.removeEventListener('templatesStateUpdated', this._onStore);
    this._store?.removeEventListener('templateCreateLoading', this._onCreateLoading);
    this._store?.removeEventListener('templateCreateLoaded', this._onCreateLoaded);
    this._store?.removeEventListener('templateCreateFailed', this._onCreateFailed);
    this._store?.removeEventListener('templateDuplicateLoaded', this._onDuplicated);
    this._store?.removeEventListener('templateDuplicateFailed', this._onMutationFailed);
    this._store?.removeEventListener('templateDeleteLoaded', this._onDeleted);
    this._store?.removeEventListener('templateDeleteFailed', this._onMutationFailed);
    this._store?.removeEventListener('defaultTemplateCleared', this._onDefaultCleared);
  }

  /** Le menu ⋮ est dans le lien de la ligne : un clic dans le menu ne doit pas ouvrir le détail. */
  private _keepMenuClicksOnPage = (e: Event): void => {
    if ((e.target as Element | null)?.closest?.('buddj-actions-dropdown')) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  private _onMenuAction = (e: Event): void => {
    const dropdown = (e.target as Element | null)?.closest?.('buddj-actions-dropdown');
    if (dropdown?.getAttribute('data-dropdown-role') !== 'template' || !this._store) return;
    const { actionId, targetId } = (e as CustomEvent<{ actionId: string; targetId: string }>).detail ?? {};
    if (!targetId) return;
    if (actionId === 'duplicate') {
      this._store.emitAction('duplicateTemplate', { templateId: targetId });
    } else if (actionId === 'delete') {
      const template = this._store.getTemplateById(targetId);
      if (!template) return;
      confirmTemplateDeletion({
        template,
        onConfirm: () => this._store?.emitAction('deleteTemplate', { templateId: targetId }),
      });
    }
  };

  private _onDuplicated = (): void => {
    getToast()?.show({ message: 'Template dupliqué' });
  };

  private _onDeleted = (): void => {
    getToast()?.show({ message: 'Template supprimé' });
  };

  private _onDefaultCleared = (): void => {
    showNoDefaultTemplateModal();
  };

  private _onMutationFailed = (e: Event): void => {
    const message = (e as CustomEvent<{ message?: string }>).detail?.message;
    getToast()?.show({ message: message ?? 'Une erreur est survenue', variant: 'error', durationMs: 3500 });
  };

  private _onCreateClick = (): void => {
    this._store?.emitAction('createTemplate');
  };

  private _setCreateButtonBusy(busy: boolean): void {
    const btn = this.querySelector('[data-templates-create]');
    if (btn instanceof HTMLButtonElement) btn.disabled = busy;
  }

  private _onCreateLoading = (): void => {
    this._setCreateButtonBusy(true);
  };

  private _onCreateLoaded = (e: Event): void => {
    this._setCreateButtonBusy(false);
    const templateId = (e as CustomEvent<{ templateId: string }>).detail?.templateId;
    if (templateId && this._navigateToPath) this._navigateToPath(`/templates/${templateId}`);
  };

  private _onCreateFailed = (e: Event): void => {
    this._setCreateButtonBusy(false);
    const message = (e as CustomEvent<{ message?: string }>).detail?.message;
    getToast()?.show({ message: message ?? 'Une erreur est survenue', variant: 'error', durationMs: 3500 });
  };

  private _onStore = (): void => {
    this._syncFromStore();
  };

  private _renderShell(): void {
    const main = document.createElement('main');
    main.className = 'screen screen--templates';
    main.id = 'templates';
    main.innerHTML = `
      <div class="screen-sticky-header-wrap templates-sticky-wrap">
        <header class="screen-header">
          <div class="screen-title-with-info"><h1 class="title">Gérer les templates</h1><buddj-screen-info topic="templates"></buddj-screen-info></div>
        </header>
      </div>
      <p class="templates-loading" hidden>Chargement des templates…</p>
      <p class="templates-error" role="alert" hidden></p>
      <section class="templates-list-wrap" aria-label="Liste des templates">
        <aside class="info-callout" role="note" aria-label="À quoi servent les templates">
          <p class="info-callout-title">À quoi servent les templates ?</p>
          <p class="info-callout-text">Un template regroupe des charges et des budgets qui reviennent chaque mois. À la création d’un mois, tu choisis un template et ses lignes remplissent le formulaire à ta place.</p>
          <p class="info-callout-text">Tu peux en garder plusieurs, par exemple un pour l’été et un pour l’hiver. Les sorties annuelles n’en font pas partie : elles ont leur propre écran.</p>
        </aside>
        <aside class="info-callout info-callout--warning" role="note" aria-label="Aucun template par défaut" data-templates-no-default hidden>
          <p class="info-callout-text">Aucun template n’est défini par défaut. Ouvre celui que tu utilises le plus et active « Par défaut » : il sera présélectionné à la création d’un mois.</p>
        </aside>
        <button type="button" class="btn btn-add-row templates-add" data-templates-create>+ Créer un template</button>
        <div class="templates-list-items" data-templates-items></div>
      </section>
    `;
    this.appendChild(main);
  }

  private _createItemMenu({ templateId, name, busy }: { templateId: string; name: string; busy: boolean }): HTMLElement {
    const dropdown = document.createElement('buddj-actions-dropdown');
    dropdown.className = 'line-actions-menu';
    dropdown.slot = 'actions';
    dropdown.setAttribute('position', 'right');
    dropdown.setAttribute('target-id', templateId);
    dropdown.setAttribute('data-dropdown-role', 'template');
    dropdown.innerHTML = `
      <button type="button" class="btn btn-menu-dots" slot="trigger" title="${escapeAttr(`Actions sur « ${name} »`)}" aria-label="${escapeAttr(`Actions sur « ${name} »`)}"${busy ? ' disabled' : ''}>⋮</button>
      <button type="button" slot="items" data-action="duplicate">Dupliquer</button>
      <hr slot="items" class="dropdown-menu-separator" aria-hidden="true" />
      <button type="button" slot="items" data-action="delete" data-variant="danger">Supprimer</button>
    `;
    return dropdown;
  }

  private _syncFromStore(): void {
    const store = this._store;
    const main = this.querySelector('#templates');
    if (!store || !main) return;

    const { templates, isLoading, loadErrorMessage, busyTemplateId } = store.getState();
    const loadingEl = main.querySelector('.templates-loading');
    const errEl = main.querySelector('.templates-error');
    const wrap = main.querySelector('[data-templates-items]');

    if (loadingEl instanceof HTMLElement) {
      loadingEl.hidden = !isLoading;
    }
    if (errEl instanceof HTMLElement) {
      const show = Boolean(loadErrorMessage) && !isLoading;
      errEl.hidden = !show;
      errEl.textContent = loadErrorMessage ?? '';
    }
    const noDefault = main.querySelector('[data-templates-no-default]');
    if (noDefault instanceof HTMLElement) {
      noDefault.hidden = templates.length === 0 || templates.some((t) => t.isDefault);
    }
    if (!wrap) return;

    if (isLoading && templates.length === 0) {
      wrap.innerHTML = '';
      return;
    }
    if (templates.length === 0 && !loadErrorMessage) {
      wrap.innerHTML = '<p class="templates-empty">Aucun template.</p>';
      return;
    }
    if (loadErrorMessage) {
      wrap.innerHTML = '';
      return;
    }

    wrap.innerHTML = '';
    for (const t of sortTemplatesByName(templates)) {
      const parsed = splitLeadingEmoji({ label: t.name, defaultIcon: DEFAULT_TEMPLATE_EMOJI });
      const link = document.createElement('a');
      link.href = `/templates/${encodeURIComponent(t.id)}`;
      link.className = 'template-list-item';
      link.setAttribute('data-template-id', t.id);
      const lineItem = document.createElement('buddj-line-item');
      lineItem.setAttribute('icon', parsed.icon);
      lineItem.setAttribute('label', parsed.text || t.name);
      lineItem.setAttribute('hide-amount', '');
      if (t.isDefault) {
        const badge = document.createElement('span');
        badge.slot = 'actions';
        badge.className = 'template-list-badge';
        badge.textContent = 'Par défaut';
        lineItem.appendChild(badge);
      }
      lineItem.appendChild(this._createItemMenu({ templateId: t.id, name: parsed.text || t.name, busy: Boolean(busyTemplateId) }));
      link.appendChild(lineItem);
      wrap.appendChild(link);
    }
  }
}

customElements.define(BuddjScreenTemplates.tagName, BuddjScreenTemplates);
