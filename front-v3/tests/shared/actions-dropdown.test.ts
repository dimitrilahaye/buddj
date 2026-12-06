/**
 * Ouverture du menu ⋮ (`buddj-actions-dropdown`) au clic sur son bouton.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { fireEvent, screen } from '@testing-library/dom';
import '../../src/register-components.js';
import { createLineActionsMenu } from '../../src/shared/line-actions-menu.js';

function panelOf(dropdown: HTMLElement): HTMLElement {
  return dropdown.shadowRoot!.querySelector('[part="panel"]') as HTMLElement;
}

function mountMenuInSummary(): { dropdown: HTMLElement; details: HTMLDetailsElement } {
  document.body.innerHTML = '<details><summary></summary><p>Contenu</p></details>';
  const details = document.querySelector('details')!;
  const dropdown = createLineActionsMenu({ subject: 'la dépense' });
  details.querySelector('summary')!.appendChild(dropdown);
  return { dropdown, details };
}

describe('menu ⋮', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('s’ouvre au clic sur ⋮ et se referme au clic suivant', () => {
    const { dropdown } = mountMenuInSummary();
    const trigger = screen.getByRole('button', { name: 'Actions sur la dépense' });

    fireEvent.click(trigger);
    expect(dropdown.hasAttribute('open')).toBe(true);
    expect(panelOf(dropdown).getAttribute('aria-hidden')).toBe('false');

    fireEvent.click(trigger);
    expect(dropdown.hasAttribute('open')).toBe(false);
    expect(panelOf(dropdown).getAttribute('aria-hidden')).toBe('true');
  });

  it('n’ouvre pas la carte qui contient le menu', () => {
    const { details } = mountMenuInSummary();

    fireEvent.click(screen.getByRole('button', { name: 'Actions sur la dépense' }));

    expect(details.open).toBe(false);
  });

  it('se referme au clic en dehors', () => {
    const { dropdown } = mountMenuInSummary();
    fireEvent.click(screen.getByRole('button', { name: 'Actions sur la dépense' }));

    fireEvent.click(document.querySelector('p')!);

    expect(dropdown.hasAttribute('open')).toBe(false);
  });

  it('n’ouvre qu’un menu à la fois', () => {
    const { dropdown } = mountMenuInSummary();
    const other = createLineActionsMenu({ subject: 'la charge' });
    document.body.appendChild(other);
    fireEvent.click(screen.getByRole('button', { name: 'Actions sur la dépense' }));

    fireEvent.click(screen.getByRole('button', { name: 'Actions sur la charge' }));

    expect(dropdown.hasAttribute('open')).toBe(false);
    expect(other.hasAttribute('open')).toBe(true);
  });
});
