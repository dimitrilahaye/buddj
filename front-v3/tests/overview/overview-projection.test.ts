import { describe, expect, it } from 'vitest';
import {
  addLine,
  createOverviewDraft,
  excludeFromAllMonths,
  hasOverviewChanges,
  projectOverview,
  removeLine,
  removeLineFromMonth,
  setLineAmount,
  setLineExcluded,
  setOverviewName,
  setOverviewSalary,
  type OverviewSimulation,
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

function idSequence(): () => string {
  let next = 0;
  return () => `line-${++next}`;
}

function draft(): OverviewSimulation {
  return createOverviewDraft({ template: defaultTemplate(), yearly: yearly(), newId: idSequence() });
}

function lineId(simulation: OverviewSimulation, label: string): string {
  return simulation.lines.find((l) => l.label.endsWith(label))!.id;
}

function project(simulation: OverviewSimulation) {
  return projectOverview({ simulation });
}

function labels(simulation: OverviewSimulation, month: number): string[] {
  return project(simulation).months[month]!.lines.map((l) => l.label);
}

describe('vue d’ensemble — copie du template et des annuels', () => {
  it('copie les lignes du template sur les 12 mois et chaque annuel sur son mois', () => {
    const simulation = draft();
    expect(simulation.lines.map((l) => [l.label, l.kind, l.origin, l.months.length])).toEqual([
      ['🏠 Loyer', 'charge', 'template', 12],
      ['🛒 Hebdo', 'budget', 'template', 12],
      ['🏖 Vacances', 'budget', 'annual', 1],
      ['🗑 Poubelles', 'charge', 'annual', 1],
    ]);
    expect(simulation.lines.find((l) => l.label === '🗑 Poubelles')!.months).toEqual([DECEMBER]);
  });

  it('donne à chaque ligne copiée son propre identifiant', () => {
    expect(draft().lines.map((l) => l.id)).toEqual(['line-1', 'line-2', 'line-3', 'line-4']);
  });

  it('garde le nom du template copié et part sans nom ni salaire', () => {
    expect(draft()).toMatchObject({ name: '', salary: 0, templateName: 'Perso', exclusions: [] });
  });

  it('sans template par défaut, ne copie que les annuels', () => {
    const simulation = createOverviewDraft({ template: null, yearly: yearly() });
    expect(simulation.templateName).toBeNull();
    expect(project(simulation).months[JANUARY]!.total).toBe(0);
    expect(project(simulation).months[DECEMBER]!.total).toBe(70);
  });
});

describe('vue d’ensemble — projection', () => {
  it('liste les 12 mois de janvier à décembre', () => {
    expect(project(draft()).months.map((m) => m.monthIndex)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  it('additionne template et annuels pour chaque mois', () => {
    const { months } = project(draft());
    expect(months[JANUARY]!.total).toBe(1900);
    expect(months[AUGUST]!.total).toBe(2100);
    expect(months[DECEMBER]!.total).toBe(1970);
  });

  it('ne montre dans un mois que les lignes qui y apparaissent', () => {
    expect(labels(draft(), DECEMBER)).toEqual(['🏠 Loyer', '🛒 Hebdo', '🗑 Poubelles']);
    expect(labels(draft(), JANUARY)).toEqual(['🏠 Loyer', '🛒 Hebdo']);
  });

  it('sans salaire, le solde vaut moins le total', () => {
    expect(project(draft()).months[JANUARY]!.balance).toBe(-1900);
  });

  it('avec un salaire, le solde vaut salaire moins total et le bilan annuel somme les 12 soldes', () => {
    const projection = project(setOverviewSalary(draft(), 2000));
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
    const simulation = createOverviewDraft({ template, yearly: createEmptyYearlyOutflowsView() });
    expect(project(simulation).months[JANUARY]!.total).toBe(0.3);
  });
});

describe('vue d’ensemble — exclusions', () => {
  it('exclure une ligne n’affecte que le mois concerné', () => {
    const base = draft();
    const simulation = setLineExcluded(base, { lineId: lineId(base, 'Loyer'), month: DECEMBER, excluded: true });
    const { months } = project(simulation);
    expect(months[DECEMBER]!.total).toBe(1270);
    expect(months[DECEMBER]!.lines[0]!.included).toBe(false);
    expect(months[JANUARY]!.total).toBe(1900);
    expect(months[JANUARY]!.lines[0]!.included).toBe(true);
  });

  it('réinclure une ligne exclue la recompte', () => {
    const base = draft();
    const id = lineId(base, 'Poubelles');
    const excluded = setLineExcluded(base, { lineId: id, month: DECEMBER, excluded: true });
    const included = setLineExcluded(excluded, { lineId: id, month: DECEMBER, excluded: false });
    expect(project(excluded).months[DECEMBER]!.total).toBe(1900);
    expect(project(included).months[DECEMBER]!.total).toBe(1970);
    expect(included.exclusions).toEqual([]);
  });

  it('exclure de tous les mois retire la ligne de chaque mois où elle apparaît', () => {
    const base = draft();
    const simulation = excludeFromAllMonths(base, { lineId: lineId(base, 'Loyer') });
    expect(project(simulation).months.map((m) => m.total)).toEqual([
      1200, 1200, 1200, 1200, 1200, 1200, 1200, 1400, 1200, 1200, 1200, 1270,
    ]);
  });
});

describe('vue d’ensemble — lignes ajoutées', () => {
  it('une charge ajoutée sur un mois ne s’ajoute qu’à ce mois', () => {
    const simulation = addLine(draft(), { kind: 'charge', label: '🎁 Cadeau', amount: 80, months: [4] });
    const { months } = project(simulation);
    expect(months[4]!.total).toBe(1980);
    expect(months[4]!.lines.filter((l) => l.origin === 'added').map((l) => l.label)).toEqual(['🎁 Cadeau']);
    expect(months[5]!.total).toBe(1900);
  });

  it('une charge ajoutée sur plusieurs mois ne s’ajoute qu’à ces mois', () => {
    const simulation = addLine(draft(), { kind: 'charge', label: '⚽ Stage', amount: 50, months: [4, 0, 2] });
    expect(project(simulation).months.map((m) => m.total)).toEqual([
      1950, 1900, 1950, 1900, 1950, 1900, 1900, 2100, 1900, 1900, 1900, 1970,
    ]);
    expect(simulation.lines.at(-1)!.months).toEqual([0, 2, 4]);
  });

  it('retirer une ligne ajoutée la supprime de tous les mois avec ses exclusions', () => {
    let simulation = addLine(draft(), {
      kind: 'budget', label: '🏃 Sport', amount: 30, months: [...Array(12).keys()], newId: () => 'sport',
    });
    simulation = setLineExcluded(simulation, { lineId: 'sport', month: 6, excluded: true });
    simulation = removeLine(simulation, { lineId: 'sport' });
    expect(project(simulation).months[JANUARY]!.total).toBe(1900);
    expect(simulation.exclusions).toEqual([]);
  });

  it('retirer une ligne d’un mois la garde sur les autres et oublie son exclusion et son montant de ce mois', () => {
    let simulation = addLine(draft(), { kind: 'charge', label: '⚽ Stage', amount: 50, months: [0, 2, 4], newId: () => 'stage' });
    simulation = setLineExcluded(simulation, { lineId: 'stage', month: 2, excluded: true });
    simulation = setLineAmount(simulation, { lineId: 'stage', amount: 60, months: [2] });
    simulation = removeLineFromMonth(simulation, { lineId: 'stage', month: 2 });
    const stage = simulation.lines.find((l) => l.id === 'stage')!;
    expect(stage.months).toEqual([0, 4]);
    expect(stage.monthAmounts).toEqual([]);
    expect(simulation.exclusions).toEqual([]);
    expect(project(simulation).months[4]!.total).toBe(1950);
  });

  it('retirer une ligne du dernier mois où elle figure la supprime', () => {
    let simulation = addLine(draft(), { kind: 'charge', label: '🎁 Cadeau', amount: 80, months: [4], newId: () => 'cadeau' });
    simulation = removeLineFromMonth(simulation, { lineId: 'cadeau', month: 4 });
    expect(simulation.lines.some((l) => l.id === 'cadeau')).toBe(false);
  });
});

describe('vue d’ensemble — montants modifiés', () => {
  it('modifier le montant sur quelques mois ne change que ces mois', () => {
    const base = draft();
    const loyer = lineId(base, 'Loyer');
    const simulation = setLineAmount(base, { lineId: loyer, amount: 850, months: [8, 9, 10] });
    const { months } = project(simulation);
    expect(months[8]!.total).toBe(2050);
    expect(months[10]!.total).toBe(2050);
    expect(months[7]!.total).toBe(2100);
    expect(months[11]!.total).toBe(1970);
    expect(months[8]!.lines[0]).toMatchObject({ amount: 850, hasMonthAmount: true });
    expect(months[0]!.lines[0]).toMatchObject({ amount: 700, hasMonthAmount: false });
    expect(simulation.lines[0]).toMatchObject({
      amount: 700,
      monthAmounts: [{ month: 8, amount: 850 }, { month: 9, amount: 850 }, { month: 10, amount: 850 }],
    });
  });

  it('modifier partout remplace le montant de base et efface les montants propres aux mois', () => {
    const base = draft();
    const loyer = lineId(base, 'Loyer');
    let simulation = setLineAmount(base, { lineId: loyer, amount: 850, months: [8, 9, 10] });
    simulation = setLineAmount(simulation, { lineId: loyer, amount: 820, months: [...Array(12).keys()] });
    expect(simulation.lines[0]).toMatchObject({ amount: 820, monthAmounts: [] });
    expect(project(simulation).months.every((m) => m.lines[0]!.amount === 820)).toBe(true);
  });

  it('remettre le montant de base sur un mois efface son montant propre', () => {
    const base = draft();
    const loyer = lineId(base, 'Loyer');
    let simulation = setLineAmount(base, { lineId: loyer, amount: 850, months: [8, 9] });
    simulation = setLineAmount(simulation, { lineId: loyer, amount: 700, months: [9] });
    expect(simulation.lines[0]!.monthAmounts).toEqual([{ month: 8, amount: 850 }]);
  });

  it('ignore les mois où la ligne n’apparaît pas', () => {
    const base = draft();
    const poubelles = lineId(base, 'Poubelles');
    const simulation = setLineAmount(base, { lineId: poubelles, amount: 90, months: [JANUARY, DECEMBER] });
    expect(simulation.lines.find((l) => l.id === poubelles)).toMatchObject({ amount: 90, monthAmounts: [] });
    expect(project(simulation).months[JANUARY]!.total).toBe(1900);
  });
});

describe('vue d’ensemble — modifications non enregistrées', () => {
  it('ne voit aucun changement tant que rien n’a bougé', () => {
    const saved = draft();
    expect(hasOverviewChanges({ current: saved, saved })).toBe(false);
  });

  it('voit un changement de salaire, de nom, d’exclusion, de ligne ou de montant', () => {
    const saved = draft();
    const loyer = lineId(saved, 'Loyer');
    expect(hasOverviewChanges({ current: setOverviewSalary(saved, 2000), saved })).toBe(true);
    expect(hasOverviewChanges({ current: setOverviewName(saved, 'Année'), saved })).toBe(true);
    expect(hasOverviewChanges({ current: setLineExcluded(saved, { lineId: loyer, month: 0, excluded: true }), saved })).toBe(true);
    expect(hasOverviewChanges({ current: addLine(saved, { kind: 'charge', label: 'X', amount: 1, months: [0] }), saved })).toBe(true);
    expect(hasOverviewChanges({ current: setLineAmount(saved, { lineId: loyer, amount: 1, months: [0] }), saved })).toBe(true);
  });

  it('ne voit plus de changement quand on revient à l’état enregistré', () => {
    const saved = draft();
    const loyer = lineId(saved, 'Loyer');
    const excluded = setLineExcluded(saved, { lineId: loyer, month: 0, excluded: true });
    const back = setLineExcluded(excluded, { lineId: loyer, month: 0, excluded: false });
    expect(hasOverviewChanges({ current: back, saved })).toBe(false);
  });

  it('ignore l’ordre des exclusions et les espaces autour du nom', () => {
    const base = setOverviewName(draft(), 'Année');
    const loyer = lineId(base, 'Loyer');
    const hebdo = lineId(base, 'Hebdo');
    const a = setLineExcluded(setLineExcluded(base, { lineId: loyer, month: 0, excluded: true }), { lineId: hebdo, month: 1, excluded: true });
    const b = setLineExcluded(setLineExcluded(base, { lineId: hebdo, month: 1, excluded: true }), { lineId: loyer, month: 0, excluded: true });
    expect(hasOverviewChanges({ current: setOverviewName(a, ' Année '), saved: b })).toBe(false);
  });
});
