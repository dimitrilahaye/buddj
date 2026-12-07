/**
 * Bouton « i » à poser à côté du titre d'un écran : `<buddj-screen-info topic="templates">`.
 * Au clic, ouvre le drawer qui explique l'écran (textes dans `shared/screen-info.ts`).
 */
import { escapeAttr } from '../../shared/escape.js';
import { SCREEN_INFOS, type ScreenInfoTopic } from '../../shared/screen-info.js';
import { getScreenInfoDrawer } from '../organisms/buddj-screen-info-drawer.js';

export class BuddjScreenInfo extends HTMLElement {
  static readonly tagName = 'buddj-screen-info';

  connectedCallback(): void {
    const info = this._info();
    if (!info || this.querySelector('button')) return;
    const label = `À propos de l’écran ${info.title}`;
    this.innerHTML = `<button type="button" class="screen-info-btn" aria-label="${escapeAttr(label)}" title="${escapeAttr(label)}"><span aria-hidden="true">i</span></button>`;
    this.querySelector('button')?.addEventListener('click', this._onClick);
  }

  private _info() {
    const topic = this.getAttribute('topic') as ScreenInfoTopic | null;
    return topic ? SCREEN_INFOS[topic] : undefined;
  }

  private _onClick = (): void => {
    const info = this._info();
    if (info) getScreenInfoDrawer().open(info);
  };
}

customElements.define(BuddjScreenInfo.tagName, BuddjScreenInfo);
