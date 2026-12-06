import { describe, it, expect } from 'vitest';
import { pickInitialTemplate, sortTemplatesByName } from '../../src/application/template/template-order.js';
import type { TemplateView } from '../../src/application/template/template-view.js';

function template(id: string, name: string, isDefault = false): TemplateView {
  return { id, name, isDefault, month: '2026-01-01T00:00:00.000Z', startingBalance: 0, outflows: [], budgets: [] };
}

describe('ordre des templates', () => {
  it('trie par nom sans tenir compte de l’émoji, de la casse ni des accents', () => {
    const sorted = sortTemplatesByName([
      template('1', '🌴 vacances'),
      template('2', '📆 Été'),
      template('3', 'Hiver'),
    ]);
    expect(sorted.map((t) => t.id)).toEqual(['2', '3', '1']);
  });

  it('propose le template par défaut en premier choix', () => {
    const initial = pickInitialTemplate([template('1', 'Automne'), template('2', 'Hiver', true)]);
    expect(initial?.id).toBe('2');
  });

  it('propose le premier par ordre alphabétique sans template par défaut', () => {
    const initial = pickInitialTemplate([template('1', 'Hiver'), template('2', 'Automne')]);
    expect(initial?.id).toBe('2');
  });

  it('ne propose rien sans template', () => {
    expect(pickInitialTemplate([])).toBeNull();
  });
});
