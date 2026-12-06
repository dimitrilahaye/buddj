/**
 * Vue d’ensemble : simulation sur 12 mois (janvier à décembre).
 * À la création, le template par défaut et les sorties annuelles sont copiés en lignes de la simulation (copie figée) ;
 * on y ajoute ensuite salaire, lignes ajoutées, montants modifiés par mois et exclusions.
 */
import type { TemplateView } from '../template/template-view.js';
import type { YearlyOutflowsView } from '../yearly-outflows/yearly-outflows-view.js';

export const OVERVIEW_MONTH_COUNT = 12;

const ALL_MONTHS: readonly number[] = [...Array(OVERVIEW_MONTH_COUNT).keys()];

export type OverviewLineKind = 'charge' | 'budget';
export type OverviewLineOrigin = 'template' | 'annual' | 'added';

/** Montant propre à un mois (0 = janvier), prioritaire sur le montant de base de la ligne. */
export type OverviewMonthAmount = { month: number; amount: number };

export type OverviewSimulationLine = {
  id: string;
  kind: OverviewLineKind;
  origin: OverviewLineOrigin;
  /** Libellé avec emoji en tête, comme les libellés API. */
  label: string;
  amount: number;
  /** Mois où la ligne apparaît (0 = janvier), triés. */
  months: readonly number[];
  monthAmounts: readonly OverviewMonthAmount[];
};

/** Ligne exclue du total d’un mois. */
export type OverviewExclusion = { lineId: string; month: number };

export type OverviewSimulation = {
  name: string;
  salary: number;
  /** Nom du template copié à la création, null s’il n’y avait pas de template par défaut. */
  templateName: string | null;
  lines: readonly OverviewSimulationLine[];
  exclusions: readonly OverviewExclusion[];
};

/** Ligne telle qu’elle apparaît dans un mois de la projection. */
export type OverviewLine = {
  id: string;
  kind: OverviewLineKind;
  origin: OverviewLineOrigin;
  label: string;
  /** Montant du mois : montant propre au mois s’il existe, sinon montant de base. */
  amount: number;
  /** Le montant du mois diffère du montant de base de la ligne. */
  hasMonthAmount: boolean;
  included: boolean;
  months: readonly number[];
};

export type OverviewMonth = {
  monthIndex: number;
  lines: OverviewLine[];
  total: number;
  balance: number;
};

export type OverviewProjection = {
  months: OverviewMonth[];
  annualBalance: number;
};

function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

function sortedMonths(months: Iterable<number>): number[] {
  return [...new Set(months)].sort((a, b) => a - b);
}

function defaultNewId(): string {
  return crypto.randomUUID();
}

export function isAllMonths(months: readonly number[]): boolean {
  return months.length === OVERVIEW_MONTH_COUNT;
}

/** Copie figée du template par défaut et des sorties annuelles. */
export function createOverviewDraft({
  template,
  yearly,
  newId = defaultNewId,
}: {
  template: TemplateView | null;
  yearly: YearlyOutflowsView;
  newId?: () => string;
}): OverviewSimulation {
  const line = (
    kind: OverviewLineKind,
    origin: OverviewLineOrigin,
    label: string,
    amount: number,
    months: readonly number[],
  ): OverviewSimulationLine => ({ id: newId(), kind, origin, label, amount, months, monthAmounts: [] });
  const lines: OverviewSimulationLine[] = [
    ...(template?.outflows ?? []).map((o) => line('charge', 'template', o.label, o.amount, ALL_MONTHS)),
    ...(template?.budgets ?? []).map((b) => line('budget', 'template', b.name, b.initialBalance, ALL_MONTHS)),
  ];
  yearly.months.forEach((month, monthIndex) => {
    month.outflows.forEach((o) => lines.push(line('charge', 'annual', o.label, o.amount, [monthIndex])));
    month.budgets.forEach((b) => lines.push(line('budget', 'annual', b.name, b.initialBalance, [monthIndex])));
  });
  return { name: '', salary: 0, templateName: template?.name ?? null, lines, exclusions: [] };
}

export function lineAmountForMonth(line: OverviewSimulationLine, month: number): number {
  return line.monthAmounts.find((m) => m.month === month)?.amount ?? line.amount;
}

export function setOverviewSalary(simulation: OverviewSimulation, salary: number): OverviewSimulation {
  return { ...simulation, salary };
}

export function setOverviewName(simulation: OverviewSimulation, name: string): OverviewSimulation {
  return { ...simulation, name };
}

function isExcluded(simulation: OverviewSimulation, { lineId, month }: OverviewExclusion): boolean {
  return simulation.exclusions.some((e) => e.lineId === lineId && e.month === month);
}

export function setLineExcluded(
  simulation: OverviewSimulation,
  { lineId, month, excluded }: OverviewExclusion & { excluded: boolean },
): OverviewSimulation {
  const others = simulation.exclusions.filter((e) => !(e.lineId === lineId && e.month === month));
  return { ...simulation, exclusions: excluded ? [...others, { lineId, month }] : others };
}

/** Exclut la ligne de tous les mois où elle apparaît. */
export function excludeFromAllMonths(simulation: OverviewSimulation, { lineId }: { lineId: string }): OverviewSimulation {
  const line = simulation.lines.find((l) => l.id === lineId);
  if (!line) return simulation;
  const others = simulation.exclusions.filter((e) => e.lineId !== lineId);
  return { ...simulation, exclusions: [...others, ...line.months.map((month) => ({ lineId, month }))] };
}

export function addLine(
  simulation: OverviewSimulation,
  {
    kind,
    label,
    amount,
    months,
    newId = defaultNewId,
  }: { kind: OverviewLineKind; label: string; amount: number; months: readonly number[]; newId?: () => string },
): OverviewSimulation {
  const line: OverviewSimulationLine = {
    id: newId(),
    kind,
    origin: 'added',
    label,
    amount,
    months: sortedMonths(months),
    monthAmounts: [],
  };
  return { ...simulation, lines: [...simulation.lines, line] };
}

export function removeLine(simulation: OverviewSimulation, { lineId }: { lineId: string }): OverviewSimulation {
  return {
    ...simulation,
    lines: simulation.lines.filter((l) => l.id !== lineId),
    exclusions: simulation.exclusions.filter((e) => e.lineId !== lineId),
  };
}

/** Retire la ligne d’un seul mois ; supprimée si elle ne figure plus dans aucun mois. */
export function removeLineFromMonth(
  simulation: OverviewSimulation,
  { lineId, month }: { lineId: string; month: number },
): OverviewSimulation {
  const line = simulation.lines.find((l) => l.id === lineId);
  if (!line) return simulation;
  const months = line.months.filter((m) => m !== month);
  if (months.length === 0) return removeLine(simulation, { lineId });
  return {
    ...simulation,
    lines: simulation.lines.map((l) =>
      l.id === lineId ? { ...l, months, monthAmounts: l.monthAmounts.filter((m) => m.month !== month) } : l,
    ),
    exclusions: simulation.exclusions.filter((e) => !(e.lineId === lineId && e.month === month)),
  };
}

/**
 * Modifie le montant de la ligne sur les mois choisis. Choisir tous les mois où elle apparaît remplace
 * le montant de base et efface les montants propres aux mois ; sinon seuls les mois choisis reçoivent ce montant.
 */
export function setLineAmount(
  simulation: OverviewSimulation,
  { lineId, amount, months }: { lineId: string; amount: number; months: readonly number[] },
): OverviewSimulation {
  const update = (line: OverviewSimulationLine): OverviewSimulationLine => {
    const chosen = new Set(months.filter((m) => line.months.includes(m)));
    if (chosen.size === 0) return line;
    if (chosen.size === line.months.length) return { ...line, amount, monthAmounts: [] };
    const kept = line.monthAmounts.filter((m) => !chosen.has(m.month));
    const added = amount === line.amount ? [] : [...chosen].map((month) => ({ month, amount }));
    return { ...line, monthAmounts: [...kept, ...added].sort((a, b) => a.month - b.month) };
  };
  return { ...simulation, lines: simulation.lines.map((l) => (l.id === lineId ? update(l) : l)) };
}

function normalized(simulation: OverviewSimulation): string {
  const exclusions = [...simulation.exclusions].sort((a, b) =>
    a.lineId === b.lineId ? a.month - b.month : a.lineId < b.lineId ? -1 : 1,
  );
  return JSON.stringify({ ...simulation, name: simulation.name.trim(), exclusions });
}

/** Vrai si `current` diffère de la dernière version enregistrée. */
export function hasOverviewChanges({
  current,
  saved,
}: {
  current: OverviewSimulation;
  saved: OverviewSimulation;
}): boolean {
  return normalized(current) !== normalized(saved);
}

export function projectOverview({ simulation }: { simulation: OverviewSimulation }): OverviewProjection {
  const months: OverviewMonth[] = ALL_MONTHS.map((monthIndex) => {
    const lines: OverviewLine[] = simulation.lines
      .filter((l) => l.months.includes(monthIndex))
      .map((l) => {
        const amount = lineAmountForMonth(l, monthIndex);
        return {
          id: l.id,
          kind: l.kind,
          origin: l.origin,
          label: l.label,
          amount,
          hasMonthAmount: amount !== l.amount,
          included: !isExcluded(simulation, { lineId: l.id, month: monthIndex }),
          months: l.months,
        };
      });
    const total = roundCents(lines.reduce((sum, l) => (l.included ? sum + l.amount : sum), 0));
    return { monthIndex, lines, total, balance: roundCents(simulation.salary - total) };
  });
  const annualBalance = roundCents(months.reduce((sum, m) => sum + m.balance, 0));
  return { months, annualBalance };
}
