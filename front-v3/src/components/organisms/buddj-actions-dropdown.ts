/**
 * Dropdown d’actions : bouton trigger + panneau avec items.
 * Émet buddj-dropdown-action avec { actionId, targetId } au clic sur un item.
 * Slots : trigger (bouton), items (boutons avec data-action="id").
 * Attribut position : "center" (défaut) | "left" | "right" — alignement du panneau par rapport au trigger.
 * Attribut `open` reflété sur l’hôte tant que le panneau est ouvert (styles du parent).
 * Si un conteneur à défilement (ex. résultats d’un drawer de recherche) couperait le panneau, celui-ci
 * s’ouvre dans la top layer (Popover API), positionné sur le trigger, et se ferme au défilement.
 */

/** Écart entre le trigger et le panneau flottant, et marge minimale avec les bords de l’écran (px). */
const FLOATING_GAP = 4;
const VIEWPORT_MARGIN = 8;
const CLIPPING_OVERFLOWS = new Set(['auto', 'scroll', 'hidden', 'clip']);

type PopoverCapable = HTMLElement & { showPopover: () => void; hidePopover: () => void };

function canFloat(el: HTMLElement): el is PopoverCapable {
  return typeof (el as Partial<PopoverCapable>).showPopover === 'function';
}

function isInside(inner: DOMRect, outer: DOMRect): boolean {
  return inner.top >= outer.top && inner.bottom <= outer.bottom && inner.left >= outer.left && inner.right <= outer.right;
}
export class BuddjActionsDropdown extends HTMLElement {
  static readonly tagName = 'buddj-actions-dropdown';

  static get observedAttributes(): string[] {
    return ['target-id', 'position'];
  }

  private _panel: HTMLElement | null = null;
  private _boundCloseOnOutside = (e: Event) => this.closeOnOutside(e);
  private _boundCloseOnViewportChange = () => this.close();

  connectedCallback(): void {
    if (this.shadowRoot) return;

    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host {
          display: inline-block;
          position: relative;
        }
        .dropdown-trigger {
          cursor: pointer;
        }
        .dropdown-panel {
          display: none;
          position: absolute;
          top: 100%;
          margin-top: 0.25rem;
          min-width: 12rem;
          background: var(--bg-card);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: var(--radius);
          box-shadow: var(--shadow);
          z-index: 100;
          padding: 0.25rem 0;
        }
        .dropdown-panel.dropdown-panel--center {
          left: 50%;
          transform: translateX(-50%);
        }
        .dropdown-panel.dropdown-panel--left {
          left: 0;
        }
        .dropdown-panel.dropdown-panel--right {
          right: 0;
        }
        .dropdown-panel.dropdown-panel--open {
          display: block;
        }
        .dropdown-panel.dropdown-panel--upward {
          top: auto;
          bottom: 100%;
          margin-top: 0;
          margin-bottom: 0.25rem;
        }
        .dropdown-panel.dropdown-panel--upward.dropdown-panel--center {
          transform: translateX(-50%);
        }
        /* Top layer : coordonnées fixes calculées depuis le trigger (annule les styles UA de [popover]). */
        .dropdown-panel.dropdown-panel--floating {
          position: fixed;
          inset: auto;
          margin: 0;
          transform: none;
          color: inherit;
          overflow: visible;
        }
        ::slotted([slot="items"]) {
          display: block;
          width: 100%;
          padding: 0.5rem 0.75rem;
          text-align: left;
          font-size: 0.9rem;
          border: none;
          background: none;
          color: var(--navy);
          cursor: pointer;
          font-family: inherit;
        }
        ::slotted([slot="items"]:hover:not(:disabled)) {
          background: rgba(255, 255, 255, 0.06);
        }
        ::slotted([slot="items"]:disabled) {
          opacity: 0.5;
          cursor: not-allowed;
        }
        ::slotted([slot="items"][data-variant="victory"]) {
          color: var(--mint);
        }
        ::slotted([slot="items"][data-variant="danger"]) {
          color: var(--danger, #e5534b);
        }
        ::slotted([slot="items"][data-variant="danger"]:hover:not(:disabled)) {
          background: rgba(229, 83, 75, 0.12);
        }
        ::slotted(hr.dropdown-menu-separator) {
          display: block;
          width: calc(100% - 1.5rem);
          margin: 0.35rem auto;
          padding: 0;
          border: none;
          border-top: 1px solid rgba(255, 255, 255, 0.12);
          height: 0;
          pointer-events: none;
        }
      </style>
      <div class="dropdown-trigger">
        <slot name="trigger"></slot>
      </div>
      <div class="dropdown-panel" part="panel" role="menu" aria-hidden="true" aria-label="Actions">
        <slot name="items"></slot>
      </div>
    `;

    this._panel = root.querySelector('.dropdown-panel');
    this.applyPositionClass();
    /* Les clics sur le trigger et les items slottés remontent à l’hôte : un seul écouteur sur `this`. */
    this.addEventListener('click', (e) => this.onHostClick(e));
    document.addEventListener('click', this._boundCloseOnOutside);
  }

  disconnectedCallback(): void {
    document.removeEventListener('click', this._boundCloseOnOutside);
    this.stopFloating();
  }

  attributeChangedCallback(name: string): void {
    if (name === 'position') {
      this.applyPositionClass();
    }
  }

  private applyPositionClass(): void {
    if (!this._panel) return;
    const pos = (this.getAttribute('position') ?? 'center').toLowerCase();
    this._panel.classList.remove('dropdown-panel--center', 'dropdown-panel--left', 'dropdown-panel--right');
    const positionClass =
      pos === 'left' ? 'dropdown-panel--left' : pos === 'right' ? 'dropdown-panel--right' : 'dropdown-panel--center';
    this._panel.classList.add(positionClass);
  }

  private toggle(): void {
    if (!this._panel) return;
    const wasOpen = this._panel.classList.contains('dropdown-panel--open');
    if (wasOpen) {
      this.close();
      return;
    }
    this._panel.classList.remove('dropdown-panel--upward');
    this._panel.classList.add('dropdown-panel--open');
    this._panel.setAttribute('aria-hidden', 'false');
    this.setAttribute('open', '');
    this.closeOtherDropdowns();
    requestAnimationFrame(() => this.adjustPosition());
  }

  close(): void {
    if (!this._panel) return;
    this.stopFloating();
    this._panel.classList.remove('dropdown-panel--open', 'dropdown-panel--upward');
    this._panel.setAttribute('aria-hidden', 'true');
    this.removeAttribute('open');
  }

  private adjustPosition(): void {
    if (!this._panel || !this._panel.classList.contains('dropdown-panel--open')) return;
    const rect = this._panel.getBoundingClientRect();
    if (rect.bottom > window.innerHeight) {
      this._panel.classList.add('dropdown-panel--upward');
    }
    const clipping = this.findScrollContainer();
    if (clipping && canFloat(this._panel) && !isInside(this._panel.getBoundingClientRect(), clipping.getBoundingClientRect())) {
      this.float(this._panel);
      return;
    }
    /* Dans une liste qui défile (ex. résultats de recherche), le panneau peut sortir de la zone visible :
       on fait défiler le conteneur juste assez pour l’afficher (sans effet s’il est déjà visible). */
    this._panel.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }

  /** Premier ancêtre (en traversant les shadow roots) qui coupe ce qui dépasse de sa boîte. */
  private findScrollContainer(): HTMLElement | null {
    let node: Node | null = this.parentNode;
    while (node && node !== document.body && node !== document.documentElement) {
      if (node instanceof ShadowRoot) {
        node = node.host;
        continue;
      }
      if (node instanceof HTMLElement) {
        const { overflowX, overflowY } = getComputedStyle(node);
        if (CLIPPING_OVERFLOWS.has(overflowY) || CLIPPING_OVERFLOWS.has(overflowX)) return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  private float(panel: PopoverCapable): void {
    const trigger = this.shadowRoot?.querySelector('.dropdown-trigger')?.getBoundingClientRect();
    if (!trigger) return;
    panel.classList.remove('dropdown-panel--upward');
    panel.classList.add('dropdown-panel--floating');
    panel.setAttribute('popover', 'manual');
    panel.showPopover();
    const { width, height } = panel.getBoundingClientRect();
    const below = trigger.bottom + FLOATING_GAP;
    const above = trigger.top - FLOATING_GAP - height;
    const top = below + height > window.innerHeight && above >= 0 ? above : below;
    const pos = (this.getAttribute('position') ?? 'center').toLowerCase();
    const preferredLeft =
      pos === 'right' ? trigger.right - width : pos === 'left' ? trigger.left : trigger.left + (trigger.width - width) / 2;
    const maxLeft = window.innerWidth - width - VIEWPORT_MARGIN;
    const left = Math.max(VIEWPORT_MARGIN, Math.min(preferredLeft, maxLeft));
    panel.style.top = `${top}px`;
    panel.style.left = `${left}px`;
    /* Le panneau ne suit pas la ligne : on le ferme si la liste ou la page défile, ou si l’écran change. */
    window.addEventListener('scroll', this._boundCloseOnViewportChange, true);
    window.addEventListener('resize', this._boundCloseOnViewportChange);
  }

  private stopFloating(): void {
    window.removeEventListener('scroll', this._boundCloseOnViewportChange, true);
    window.removeEventListener('resize', this._boundCloseOnViewportChange);
    const panel = this._panel;
    if (!panel?.classList.contains('dropdown-panel--floating')) return;
    if (canFloat(panel)) {
      try {
        panel.hidePopover();
      } catch {
        /* Déjà masqué (ex. élément retiré du DOM). */
      }
    }
    panel.removeAttribute('popover');
    panel.classList.remove('dropdown-panel--floating');
    panel.style.removeProperty('top');
    panel.style.removeProperty('left');
  }

  private closeOnOutside(e: Event): void {
    const target = e.target as Node;
    if (this.contains(target) || this.shadowRoot?.contains(target)) return;
    this.close();
  }

  private closeOtherDropdowns(): void {
    const all = document.querySelectorAll<BuddjActionsDropdown>(BuddjActionsDropdown.tagName);
    all.forEach((el) => {
      if (el !== this) el.close();
    });
  }

  private onHostClick(e: Event): void {
    const trigger = (e.target as Element).closest?.('[slot="trigger"]');
    if (trigger?.parentElement === this) {
      /* Ne pas laisser le clic ouvrir un parent (ex. <summary> d’une carte budget). */
      e.preventDefault();
      e.stopPropagation();
      this.toggle();
      return;
    }
    this.onPanelClick(e);
  }

  private onPanelClick(e: Event): void {
    const target = (e.target as Element).closest?.('[slot="items"]');
    if (!target) return;
    const actionId = (target as Element).getAttribute('data-action');
    if (!actionId) return;
    e.preventDefault();
    e.stopPropagation();
    this.close();
    const targetId = this.getAttribute('target-id') ?? this.getAttribute('data-target-id') ?? '';
    this.dispatchEvent(
      new CustomEvent('buddj-dropdown-action', {
        bubbles: true,
        composed: true,
        detail: { actionId, targetId },
      })
    );
  }
}

customElements.define(BuddjActionsDropdown.tagName, BuddjActionsDropdown);
