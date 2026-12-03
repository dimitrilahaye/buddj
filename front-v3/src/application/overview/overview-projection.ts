/**
 * Vue d’ensemble : projection sur 12 mois (janvier à décembre) du template par défaut et des sorties annuelles,
 * avec une simulation locale (salaire, exclusions par mois, lignes simulées). Rien n’est persisté.
 */
import type { TemplateView } from '../template/template-view.js';
import type { YearlyOutflowsView } from '../yearly-outflows/yearly-outflows-view.js';

export const OVERVIEW_MONTH_COUNT = 12;

export type OverviewLineKind = 'charge' | 'budget';
export type OverviewLineSource = 'template' | 'annual' | 'simulated';

/** `'all'` : tous les mois ; sinon index des mois choisis (0 = janvier). */
export type SimulatedLineScope = 'all' | readonly number[];

export type SimulatedLine = {
  id: string;
  kind: OverviewLineKind;
  /** Libellé avec emoji en tête, comme les libellés API. */
  label: string;
  amount: number;
  scope: SimulatedLineScope;
};

export type OverviewSimulation = {
  salary: number;
  excludedKeys: ReadonlySet<string>;
  simulatedLines: readonly SimulatedLine[];
};

export type OverviewLine = {
  source: OverviewLineSource;
  kind: OverviewLineKind;
  id: string;
  label: string;
  amount: number;
  included: boolean;
  /** Renseigné pour les lignes simulées. */
  scope?: SimulatedLineScope;
};

export type OverviewMonth = {
  monthIndex: number;
  templateCharges: OverviewLine[];
  templateBudgets: OverviewLine[];
  annualCharges: OverviewLine[];
  annualBudgets: OverviewLine[];
  simulatedLines: OverviewLine[];
  total: number;
  balance: number;
};

export type OverviewProjection = {
  months: OverviewMonth[];
  annualBalance: number;
};

type LineRef = { source: OverviewLineSource; kind: OverviewLineKind; id: string };

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

export function overviewLineKey({ monthIndex, source, kind, id }: LineRef & { monthIndex: number }): string {
  return `${monthIndex}:${source}:${kind}:${id}`;
}

export function emptyOverviewSimulation(): OverviewSimulation {
  return { salary: 0, excludedKeys: new Set(), simulatedLines: [] };
}

export function setOverviewSalary(simulation: OverviewSimulation, salary: number): OverviewSimulation {
  return { ...simulation, salary };
}

export function setLineExcluded(
  simulation: OverviewSimulation,
  { monthIndex, source, kind, id, excluded }: LineRef & { monthIndex: number; excluded: boolean },
): OverviewSimulation {
  const excludedKeys = new Set(simulation.excludedKeys);
  const key = overviewLineKey({ monthIndex, source, kind, id });
  if (excluded) excludedKeys.add(key);
  else excludedKeys.delete(key);
  return { ...simulation, excludedKeys };
}

export function excludeFromAllMonths(simulation: OverviewSimulation, ref: LineRef): OverviewSimulation {
  const excludedKeys = new Set(simulation.excludedKeys);
  for (let monthIndex = 0; monthIndex < OVERVIEW_MONTH_COUNT; monthIndex++) {
    excludedKeys.add(overviewLineKey({ monthIndex, ...ref }));
  }
  return { ...simulation, excludedKeys };
}

export function addSimulatedLine(simulation: OverviewSimulation, line: SimulatedLine): OverviewSimulation {
  return { ...simulation, simulatedLines: [...simulation.simulatedLines, line] };
}

export function removeSimulatedLine(simulation: OverviewSimulation, { id }: { id: string }): OverviewSimulation {
  const removed = simulation.simulatedLines.find((l) => l.id === id);
  if (!removed) return simulation;
  const excludedKeys = new Set(simulation.excludedKeys);
  for (let monthIndex = 0; monthIndex < OVERVIEW_MONTH_COUNT; monthIndex++) {
    excludedKeys.delete(overviewLineKey({ monthIndex, source: 'simulated', kind: removed.kind, id }));
  }
  return {
    ...simulation,
    excludedKeys,
    simulatedLines: simulation.simulatedLines.filter((l) => l.id !== id),
  };
}

/** Retire la ligne simulée d’un seul mois ; supprimée si elle ne figure plus dans aucun mois. */
export function removeSimulatedLineFromMonth(
  simulation: OverviewSimulation,
  { id, monthIndex }: { id: string; monthIndex: number },
): OverviewSimulation {
  const line = simulation.simulatedLines.find((l) => l.id === id);
  if (!line) return simulation;
  const months = line.scope === 'all' ? [...Array(OVERVIEW_MONTH_COUNT).keys()] : [...line.scope];
  const remaining = months.filter((m) => m !== monthIndex);
  if (remaining.length === 0) return removeSimulatedLine(simulation, { id });
  const excludedKeys = new Set(simulation.excludedKeys);
  excludedKeys.delete(overviewLineKey({ monthIndex, source: 'simulated', kind: line.kind, id }));
  return {
    ...simulation,
    excludedKeys,
    simulatedLines: simulation.simulatedLines.map((l) => (l.id === id ? { ...l, scope: remaining } : l)),
  };
}

/** Terminer la simulation : le salaire est une donnée d’entrée, il est conservé. */
export function resetOverviewSimulation(simulation: OverviewSimulation): OverviewSimulation {
  return { ...emptyOverviewSimulation(), salary: simulation.salary };
}

export function isOverviewSimulating(simulation: OverviewSimulation): boolean {
  return simulation.excludedKeys.size > 0 || simulation.simulatedLines.length > 0;
}

function sumIncluded(lines: OverviewLine[]): number {
  return lines.reduce((sum, l) => (l.included ? sum + l.amount : sum), 0);
}

export function projectOverview({
  template,
  yearly,
  simulation,
}: {
  template: TemplateView | null;
  yearly: YearlyOutflowsView;
  simulation: OverviewSimulation;
}): OverviewProjection {
  const months: OverviewMonth[] = [];
  for (let monthIndex = 0; monthIndex < OVERVIEW_MONTH_COUNT; monthIndex++) {
    const line = (ref: LineRef, label: string, amount: number, scope?: SimulatedLineScope): OverviewLine => ({
      ...ref,
      label,
      amount,
      included: !simulation.excludedKeys.has(overviewLineKey({ monthIndex, ...ref })),
      ...(scope !== undefined ? { scope } : {}),
    });
    const yearlyMonth = yearly.months[monthIndex] ?? { outflows: [], budgets: [] };
    const templateCharges = (template?.outflows ?? []).map((o) =>
      line({ source: 'template', kind: 'charge', id: o.id }, o.label, o.amount),
    );
    const templateBudgets = (template?.budgets ?? []).map((b) =>
      line({ source: 'template', kind: 'budget', id: b.id }, b.name, b.initialBalance),
    );
    const annualCharges = yearlyMonth.outflows.map((o) =>
      line({ source: 'annual', kind: 'charge', id: o.id }, o.label, o.amount),
    );
    const annualBudgets = yearlyMonth.budgets.map((b) =>
      line({ source: 'annual', kind: 'budget', id: b.id }, b.name, b.initialBalance),
    );
    const simulatedLines = simulation.simulatedLines
      .filter((s) => s.scope === 'all' || s.scope.includes(monthIndex))
      .map((s) => line({ source: 'simulated', kind: s.kind, id: s.id }, s.label, s.amount, s.scope));
    const total = roundCents(
      [templateCharges, templateBudgets, annualCharges, annualBudgets, simulatedLines].reduce(
        (sum, lines) => sum + sumIncluded(lines),
        0,
      ),
    );
    months.push({
      monthIndex,
      templateCharges,
      templateBudgets,
      annualCharges,
      annualBudgets,
      simulatedLines,
      total,
      balance: roundCents(simulation.salary - total),
    });
  }
  const annualBalance = roundCents(months.reduce((sum, m) => sum + m.balance, 0));
  return { months, annualBalance };
}
