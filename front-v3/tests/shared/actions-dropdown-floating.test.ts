/**
 * Menu ⋮ dans une liste qui défile (résultats des drawers de recherche) : le panneau ne doit pas être coupé.
 * happy-dom ne fait pas de mise en page : les positions sont simulées et la Popover API bouchonnée.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fireEvent } from '@testing-library/dom';
import '../../src/register-components.js';
import { createLineActionsMenu } from '../../src/shared/line-actions-menu.js';

type Box = { top: number; left: number; width: number; height: number };

function stubBox(el: Element, box: Box): void {
  const rect = {
    ...box,
    x: box.left,
    y: box.top,
    right: box.left + box.width,
    bottom: box.top + box.height,
    toJSON: () => ({}),
  } as DOMRect;
  Object.defineProperty(el, 'getBoundingClientRect', { configurable: true, value: () => rect });
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Liste défilante de 50 px de haut contenant une ligne avec son menu ⋮ (trigger en haut à droite). */
function mountMenuInScrollingList({ listHeight }: { listHeight: number }): {
  dropdown: HTMLElement;
  panel: HTMLElement;
} {
  document.body.innerHTML = '<div class="results" style="overflow-y: auto"><div class="row"></div></div>';
  const list = document.querySelector('.results')!;
  const dropdown = createLineActionsMenu({ subject: 'la dépense' });
  document.querySelector('.row')!.appendChild(dropdown);
  const panel = dropdown.shadowRoot!.querySelector('.dropdown-panel') as HTMLElement;
  stubBox(list, { top: 100, left: 0, width: 400, height: listHeight });
  stubBox(dropdown.shadowRoot!.querySelector('.dropdown-trigger')!, { top: 110, left: 350, width: 30, height: 30 });
  stubBox(panel, { top: 144, left: 188, width: 192, height: 100 });
  return { dropdown, panel };
}

async function openMenu(dropdown: HTMLElement): Promise<void> {
  /* happy-dom ne fait pas remonter le clic du bouton slotté jusqu’au trigger du shadow DOM. */
  fireEvent.click(dropdown.shadowRoot!.querySelector('.dropdown-trigger')!);
  await nextFrame();
}

describe('menu ⋮ dans une liste qui défile', () => {
  const showPopover = vi.fn();
  const hidePopover = vi.fn();

  beforeEach(() => {
    Object.assign(HTMLElement.prototype, { showPopover, hidePopover });
  });

  afterEach(() => {
    const proto = HTMLElement.prototype as Partial<{ showPopover: unknown; hidePopover: unknown }>;
    delete proto.showPopover;
    delete proto.hidePopover;
    showPopover.mockReset();
    hidePopover.mockReset();
    document.body.innerHTML = '';
  });

  it('sort le panneau de la liste quand elle le couperait, aligné à droite sous le trigger', async () => {
    const { dropdown, panel } = mountMenuInScrollingList({ listHeight: 50 });

    await openMenu(dropdown);

    expect(panel.getAttribute('popover')).toBe('manual');
    expect(showPopover).toHaveBeenCalledOnce();
    expect(panel.style.top).toBe('144px');
    expect(panel.style.left).toBe('188px');
  });

  it('ouvre le panneau au-dessus du trigger quand il n’y a pas la place en dessous', async () => {
    const { dropdown, panel } = mountMenuInScrollingList({ listHeight: 50 });
    stubBox(dropdown.shadowRoot!.querySelector('.dropdown-trigger')!, {
      top: window.innerHeight - 40,
      left: 350,
      width: 30,
      height: 30,
    });

    await openMenu(dropdown);

    expect(panel.style.top).toBe(`${window.innerHeight - 40 - 4 - 100}px`);
  });

  it('referme le panneau flottant au clic sur une action et le rend à la liste', async () => {
    const { dropdown, panel } = mountMenuInScrollingList({ listHeight: 50 });
    const actions: string[] = [];
    dropdown.addEventListener('buddj-dropdown-action', (e) => actions.push((e as CustomEvent).detail.actionId));
    await openMenu(dropdown);

    fireEvent.click(dropdown.querySelector('[data-action="edit"]')!);

    expect(actions).toEqual(['edit']);
    expect(hidePopover).toHaveBeenCalledOnce();
    expect(panel.hasAttribute('popover')).toBe(false);
    expect(panel.style.top).toBe('');
    expect(dropdown.hasAttribute('open')).toBe(false);
  });

  it('referme le panneau flottant quand la liste défile', async () => {
    const { dropdown } = mountMenuInScrollingList({ listHeight: 50 });
    await openMenu(dropdown);

    fireEvent.scroll(document.querySelector('.results')!);

    expect(dropdown.hasAttribute('open')).toBe(false);
    expect(hidePopover).toHaveBeenCalledOnce();
  });

  it('laisse le panneau dans la liste quand il y tient', async () => {
    const { dropdown, panel } = mountMenuInScrollingList({ listHeight: 300 });

    await openMenu(dropdown);

    expect(dropdown.hasAttribute('open')).toBe(true);
    expect(panel.hasAttribute('popover')).toBe(false);
    expect(showPopover).not.toHaveBeenCalled();
  });
});
