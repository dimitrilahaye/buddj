import { describe, expect, it } from 'vitest';
import {
  addSimulatedLine,
  emptyOverviewSimulation,
  excludeFromAllMonths,
  isOverviewSimulating,
  projectOverview,
  removeSimulatedLine,
  removeSimulatedLineFromMonth,
  resetOverviewSimulation,
  setLineExcluded,
  setOverviewSalary,
} from '../../src/application/overview/overview-projection.js';
import type { TemplateView } from '../../src/application/template/template-view.js';
import {
  createEmptyYearlyOutflowsView,
  type YearlyOutflowsView,
} from '../../src/application/yearly-outflows/yearly-outflows-view.js';

const DECEMBER = 11;
const AUGUST = 7;
const JANUARY = 0;

function defaultTemplate(): TemplateView {
  return {
    id: 'tpl',
    name: 'Perso',
    isDefault: true,
    month: '2026-01-01T00:00:00.000Z',
    startingBalance: 0,
    outflows: [{ id: 'loyer', label: '🏠 Loyer', amount: 700, isChecked: false, pendingFrom: null }],
    budgets: [{ id: 'hebdo', name: '🛒 Hebdo', initialBalance: 1200, pendingFrom: null }],
  };
}

function yearly(): YearlyOutflowsView {
  const view = createEmptyYearlyOutflowsView();
  view.months[DECEMBER]!.outflows.push({ id: 'poubelles', month: 12, label: '🗑 Poubelles', amount: 70 });
  view.months[AUGUST]!.budgets.push({ id: 'vacances', month: 8, name: '🏖 Vacances', initialBalance: 200 });
  return view;
}

function project(simulation = emptyOverviewSimulation()) {
  return projectOverview({ template: defaultTemplate(), yearly: yearly(), simulation });
}

describe('vue d’ensemble — projection', () => {
  it('liste les 12 mois de janvier à décembre', () => {
    expect(project().months.map((m) => m.monthIndex)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('additionne template et annuels pour chaque mois', () => {
    const { months } = project();
    expect(months[JANUARY]!.total).toBe(1900);
    expect(months[AUGUST]!.total).toBe(2100);
    expect(months[DECEMBER]!.total).toBe(1970);
  });

  it('sépare les lignes du template et les lignes annuelles', () => {
    const december = project().months[DECEMBER]!;
    expect(december.templateCharges.map((l) => l.label)).toEqual(['🏠 Loyer']);
    expect(december.templateBudgets.map((l) => l.label)).toEqual(['🛒 Hebdo']);
    expect(december.annualCharges.map((l) => l.label)).toEqual(['🗑 Poubelles']);
    expect(december.annualBudgets).toEqual([]);
  });

  it('sans salaire, le solde vaut moins le total', () => {
    const { months } = project();
    expect(months[JANUARY]!.balance).toBe(-1900);
  });

  it('avec un salaire, le solde vaut salaire moins total et le bilan annuel somme les 12 soldes', () => {
    const projection = project(setOverviewSalary(emptyOverviewSimulation(), 2000));
    expect(projection.months[JANUARY]!.balance).toBe(100);
    expect(projection.months[AUGUST]!.balance).toBe(-100);
    expect(projection.months[DECEMBER]!.balance).toBe(30);
    expect(projection.annualBalance).toBe(10 * 100 - 100 + 30);
  });

  it('arrondit les totaux au centime', () => {
    const template = defaultTemplate();
    template.outflows = [
      { id: 'a', label: 'A', amount: 0.1, isChecked: false, pendingFrom: null },
      { id: 'b', label: 'B', amount: 0.2, isChecked: false, pendingFrom: null },
    ];
    template.budgets = [];
    const projection = projectOverview({
      template,
      yearly: createEmptyYearlyOutflowsView(),
      simulation: emptyOverviewSimulation(),
    });
    expect(projection.months[JANUARY]!.total).toBe(0.3);
  });

  it('sans template par défaut, ne compte que les annuels', () => {
    const projection = projectOverview({
      template: null,
      yearly: yearly(),
      simulation: emptyOverviewSimulation(),
    });
    expect(projection.months[JANUARY]!.total).toBe(0);
    expect(projection.months[DECEMBER]!.total).toBe(70);
  });
});

describe('vue d’ensemble — exclusions', () => {
  it('exclure une ligne du template n’affecte que le mois concerné', () => {
    const simulation = setLineExcluded(emptyOverviewSimulation(), {
      monthIndex: DECEMBER,
      source: 'template',
      kind: 'charge',
      id: 'loyer',
      excluded: true,
    });
    const { months } = project(simulation);
    expect(months[DECEMBER]!.total).toBe(1270);
    expect(months[DECEMBER]!.templateCharges[0]!.included).toBe(false);
    expect(months[JANUARY]!.total).toBe(1900);
    expect(months[JANUARY]!.templateCharges[0]!.included).toBe(true);
  });

  it('réinclure une ligne exclue la recompte', () => {
    const excluded = setLineExcluded(emptyOverviewSimulation(), {
      monthIndex: DECEMBER, source: 'annual', kind: 'charge', id: 'poubelles', excluded: true,
    });
    const included = setLineExcluded(excluded, {
      monthIndex: DECEMBER, source: 'annual', kind: 'charge', id: 'poubelles', excluded: false,
    });
    expect(project(excluded).months[DECEMBER]!.total).toBe(1900);
    expect(project(included).months[DECEMBER]!.total).toBe(1970);
  });

  it('exclure de tous les mois retire la ligne des 12 mois', () => {
    const simulation = excludeFromAllMonths(emptyOverviewSimulation(), {
      source: 'template',
      kind: 'charge',
      id: 'loyer',
    });
    const { months } = project(simulation);
    expect(months.map((m) => m.total)).toEqual([
      1200, 1200, 1200, 1200, 1200, 1200, 1200, 1400, 1200, 1200, 1200, 1270,
    ]);
  });
});

describe('vue d’ensemble — lignes simulées', () => {
  it('une charge simulée sur un mois ne s’ajoute qu’à ce mois', () => {
    const simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'cadeau', kind: 'charge', label: '🎁 Cadeau', amount: 80, scope: [4],
    });
    const { months } = project(simulation);
    expect(months[4]!.total).toBe(1980);
    expect(months[4]!.simulatedLines.map((l) => l.label)).toEqual(['🎁 Cadeau']);
    expect(months[5]!.total).toBe(1900);
    expect(months[5]!.simulatedLines).toEqual([]);
  });

  it('une charge simulée sur plusieurs mois choisis ne s’ajoute qu’à ces mois', () => {
    const simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'stage', kind: 'charge', label: '⚽ Stage', amount: 50, scope: [0, 2, 4],
    });
    const { months } = project(simulation);
    expect(months.map((m) => m.total)).toEqual([
      1950, 1900, 1950, 1900, 1950, 1900, 1900, 2100, 1900, 1900, 1900, 1970,
    ]);
    expect(months[2]!.simulatedLines[0]!.scope).toEqual([0, 2, 4]);
  });

  it('un budget simulé sur tous les mois s’ajoute aux 12 mois', () => {
    const simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'sport', kind: 'budget', label: '🏃 Sport', amount: 30, scope: 'all',
    });
    const { months } = project(simulation);
    expect(months.every((m) => m.simulatedLines.length === 1)).toBe(true);
    expect(months[JANUARY]!.total).toBe(1930);
    expect(months[DECEMBER]!.total).toBe(2000);
  });

  it('exclure une ligne simulée « tous les mois » sur un mois ne change que ce mois', () => {
    let simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'sport', kind: 'budget', label: '🏃 Sport', amount: 30, scope: 'all',
    });
    simulation = setLineExcluded(simulation, {
      monthIndex: 6, source: 'simulated', kind: 'budget', id: 'sport', excluded: true,
    });
    const { months } = project(simulation);
    expect(months[6]!.total).toBe(1900);
    expect(months[6]!.simulatedLines[0]!.included).toBe(false);
    expect(months[5]!.total).toBe(1930);
  });

  it('retirer une ligne simulée la supprime de tous les mois', () => {
    let simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'sport', kind: 'budget', label: '🏃 Sport', amount: 30, scope: 'all',
    });
    simulation = removeSimulatedLine(simulation, { id: 'sport' });
    const { months } = project(simulation);
    expect(months.every((m) => m.simulatedLines.length === 0)).toBe(true);
    expect(months[JANUARY]!.total).toBe(1900);
  });

  it('retirer d’un mois une ligne simulée sur tous les mois la garde sur les 11 autres', () => {
    let simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'sport', kind: 'budget', label: '🏃 Sport', amount: 30, scope: 'all',
    });
    simulation = removeSimulatedLineFromMonth(simulation, { id: 'sport', monthIndex: 6 });
    const { months } = project(simulation);
    expect(months[6]!.simulatedLines).toEqual([]);
    expect(months[6]!.total).toBe(1900);
    expect(months[5]!.total).toBe(1930);
    expect(months[5]!.simulatedLines[0]!.scope).toEqual([0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
  });

  it('retirer d’un mois une ligne simulée sur des mois choisis ne touche pas les autres', () => {
    let simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'stage', kind: 'charge', label: '⚽ Stage', amount: 50, scope: [0, 2, 4],
    });
    simulation = setLineExcluded(simulation, {
      monthIndex: 2, source: 'simulated', kind: 'charge', id: 'stage', excluded: true,
    });
    simulation = removeSimulatedLineFromMonth(simulation, { id: 'stage', monthIndex: 2 });
    const { months } = project(simulation);
    expect(months[2]!.simulatedLines).toEqual([]);
    expect(months[0]!.simulatedLines[0]!.scope).toEqual([0, 4]);
    expect(months[4]!.total).toBe(1950);
    expect(isOverviewSimulating(simulation)).toBe(true);
    expect(simulation.excludedKeys.size).toBe(0);
  });

  it('retirer du dernier mois où elle figure supprime la ligne simulée', () => {
    let simulation = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'cadeau', kind: 'charge', label: '🎁 Cadeau', amount: 80, scope: [4],
    });
    simulation = removeSimulatedLineFromMonth(simulation, { id: 'cadeau', monthIndex: 4 });
    expect(simulation.simulatedLines).toEqual([]);
    expect(isOverviewSimulating(simulation)).toBe(false);
  });
});

describe('vue d’ensemble — session de simulation', () => {
  it('n’est pas en simulation au départ, ni après la seule saisie du salaire', () => {
    expect(isOverviewSimulating(emptyOverviewSimulation())).toBe(false);
    expect(isOverviewSimulating(setOverviewSalary(emptyOverviewSimulation(), 2000))).toBe(false);
  });

  it('est en simulation dès une exclusion ou une ligne simulée', () => {
    const excluded = setLineExcluded(emptyOverviewSimulation(), {
      monthIndex: 0, source: 'template', kind: 'charge', id: 'loyer', excluded: true,
    });
    const added = addSimulatedLine(emptyOverviewSimulation(), {
      id: 'x', kind: 'charge', label: 'X', amount: 1, scope: [0],
    });
    expect(isOverviewSimulating(excluded)).toBe(true);
    expect(isOverviewSimulating(added)).toBe(true);
  });

  it('la réinitialisation efface exclusions et lignes simulées mais garde le salaire', () => {
    let simulation = setOverviewSalary(emptyOverviewSimulation(), 2000);
    simulation = setLineExcluded(simulation, {
      monthIndex: DECEMBER, source: 'template', kind: 'charge', id: 'loyer', excluded: true,
    });
    simulation = addSimulatedLine(simulation, {
      id: 'sport', kind: 'budget', label: '🏃 Sport', amount: 30, scope: 'all',
    });
    const reset = resetOverviewSimulation(simulation);
    expect(isOverviewSimulating(reset)).toBe(false);
    expect(reset.salary).toBe(2000);
    expect(project(reset).months[DECEMBER]!.balance).toBe(30);
  });
});
