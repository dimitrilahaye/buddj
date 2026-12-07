/**
 * Drawer qui explique un écran, ouvert par le bouton « i » posé à côté de son titre.
 * Une seule instance, créée à la volée dans <body> au premier besoin (voir `getScreenInfoDrawer`).
 * Se ferme en touchant le fond ou par Échap.
 */
import { escapeAttr, escapeHtml } from '../../shared/escape.js';
import type { ScreenInfo } from '../../shared/screen-info.js';

const OPEN_CLASS = 'charge-add-drawer--open';

export class BuddjScreenInfoDrawer extends HTMLElement {
  static readonly tagName = 'buddj-screen-info-drawer';

  constructor() {
    super();
    this.addEventListener('click', this._onClick);
    this.addEventListener('keydown', this._onKeyDown);
  }

  open({ title, paragraphs }: ScreenInfo): void {
    this.innerHTML = `
      <div class="charge-add-drawer-backdrop" data-screen-info-backdrop data-screen-info-close></div>
      <div class="charge-add-drawer-panel screen-info-drawer-panel" role="dialog" aria-modal="true" tabindex="-1" aria-label="${escapeAttr(title)}">
        <div class="charge-add-drawer-header">
          <h2 class="charge-add-drawer-title">${escapeHtml(title)}</h2>
        </div>
        <div class="charge-add-drawer-body screen-info-drawer-body">
          ${paragraphs.map((p) => `<p class="screen-info-drawer-text">${escapeHtml(p)}</p>`).join('')}
        </div>
      </div>
    `;
    this.classList.add(OPEN_CLASS);
    this.querySelector<HTMLElement>('[role="dialog"]')?.focus();
  }

  close(): void {
    this.classList.remove(OPEN_CLASS);
  }

  private _onClick = (e: Event): void => {
    if (e.target instanceof Element && e.target.closest('[data-screen-info-close]')) this.close();
  };

  private _onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') this.close();
  };
}

customElements.define(BuddjScreenInfoDrawer.tagName, BuddjScreenInfoDrawer);

/** Renvoie le drawer d'explication, en le créant dans <body> s'il n'existe pas encore. */
export function getScreenInfoDrawer(): BuddjScreenInfoDrawer {
  const existing = document.querySelector(BuddjScreenInfoDrawer.tagName);
  if (existing instanceof BuddjScreenInfoDrawer) return existing;
  const drawer = document.createElement(BuddjScreenInfoDrawer.tagName) as BuddjScreenInfoDrawer;
  document.body.appendChild(drawer);
  return drawer;
}
