/**
 * Données fictives des captures d’écran, cohérentes entre les écrans.
 * Les dates supposent que l’horloge est figée au 7 décembre 2026 (voir site/tools/capture-screens.mjs).
 */
import { mapApiMonthPayloadToView, type ApiMonthPayload } from '../adapters/map-api-month-to-view.js';
import {
  addLine,
  createOverviewDraft,
  setOverviewName,
  setOverviewSalary,
} from '../application/overview/overview-projection.js';
import type { OverviewSimulationView } from '../application/overview/overview-simulation-service.js';
import type { ProjectView } from '../application/project/project-view.js';
import type { SavingsAccountView } from '../application/savings-account/savings-account-types.js';
import type { TemplateView } from '../application/template/template-view.js';
import {
  createEmptyYearlyOutflowsView,
  type YearlyOutflowsView,
} from '../application/yearly-outflows/yearly-outflows-view.js';
import type { MonthView } from '../application/month/month-view.js';
import type { InMemoryTrackedSpending } from '../adapters/spending-tracker-service-from-in-memory.js';

const round = (value: number): number => Math.round(value * 100) / 100;
const sum = (values: number[]): number => round(values.reduce((acc, v) => acc + v, 0));

function sequence(prefix: string): () => string {
  let next = 0;
  return () => `${prefix}-${++next}`;
}

/* ---------- Template ---------- */

const classicOutflows = [
  { label: '🏠 Loyer', amount: 850 },
  { label: '⚡ Électricité', amount: 64.9 },
  { label: '📱 Forfait mobile', amount: 12.99 },
  { label: '🌐 Box internet', amount: 29.99 },
  { label: '🎵 Streaming musique', amount: 10.99 },
  { label: '🏋️ Salle de sport', amount: 34.9 },
];

const classicBudgets = [
  { name: '🛒 Courses', initialBalance: 400 },
  { name: '🍻 Sorties', initialBalance: 150 },
  { name: '🚆 Transport', initialBalance: 80 },
];

export const templates: TemplateView[] = [
  {
    id: 'template-classic',
    name: '☀️ Mois classique',
    isDefault: true,
    month: '2026-12-01T00:00:00.000Z',
    startingBalance: 0,
    outflows: classicOutflows.map((o, i) => ({ id: `template-outflow-${i + 1}`, ...o, isChecked: false, pendingFrom: null })),
    budgets: classicBudgets.map((b, i) => ({ id: `template-budget-${i + 1}`, ...b })),
  },
  {
    id: 'template-winter',
    name: '❄️ Mois d’hiver',
    isDefault: false,
    month: '2026-12-01T00:00:00.000Z',
    startingBalance: 0,
    outflows: [
      ...classicOutflows.filter((o) => o.label !== '⚡ Électricité'),
      { label: '⚡ Électricité', amount: 98.5 },
    ].map((o, i) => ({ id: `template-winter-outflow-${i + 1}`, ...o, isChecked: false, pendingFrom: null })),
    budgets: [...classicBudgets, { name: '🎿 Ski', initialBalance: 200 }].map((b, i) => ({
      id: `template-winter-budget-${i + 1}`,
      ...b,
    })),
  },
];

/* ---------- Sorties annuelles ---------- */

function buildYearlyOutflows(): YearlyOutflowsView {
  const view = createEmptyYearlyOutflowsView();
  const id = sequence('yearly');
  const outflow = (month: number, label: string, amount: number): void => {
    view.months[month - 1]!.outflows.push({ id: id(), month, label, amount });
  };
  const budget = (month: number, name: string, initialBalance: number): void => {
    view.months[month - 1]!.budgets.push({ id: id(), month, name, initialBalance });
  };
  outflow(1, '🛡️ Assurance habitation', 216);
  outflow(3, '🚗 Assurance auto', 624);
  outflow(6, '🔧 Entretien chaudière', 140);
  budget(9, '🎒 Rentrée', 250);
  outflow(10, '🏛️ Taxe foncière', 980);
  outflow(12, '☁️ Abonnement cloud', 59.99);
  budget(12, '🎁 Cadeaux de Noël', 300);
  return view;
}

export const yearlyOutflows = buildYearlyOutflows();

/* ---------- Mois courant ---------- */

type Outflow = { label: string; amount: number; isChecked: boolean; isYearly?: boolean };
type Expense = { label: string; amount: number; isChecked: boolean; date: string };
type WeeklyBudget = { name: string; initialBalance: number; isYearly?: boolean; expenses: Expense[] };

const decemberOutflows: Outflow[] = [
  { label: '☁️ Abonnement cloud', amount: 59.99, isChecked: false, isYearly: true },
  { label: '🏠 Loyer', amount: 850, isChecked: true },
  { label: '⚡ Électricité', amount: 64.9, isChecked: false },
  { label: '📱 Forfait mobile', amount: 12.99, isChecked: true },
  { label: '🌐 Box internet', amount: 29.99, isChecked: false },
  { label: '🎵 Streaming musique', amount: 10.99, isChecked: false },
  { label: '🏋️ Salle de sport', amount: 34.9, isChecked: false },
];

const decemberBudgets: WeeklyBudget[] = [
  {
    name: '🎁 Cadeaux de Noël',
    initialBalance: 300,
    isYearly: true,
    expenses: [{ label: '📚 Livres', amount: 46.5, isChecked: true, date: '2026-12-05' }],
  },
  {
    name: '🛒 Courses',
    initialBalance: 400,
    expenses: [
      { label: '🛒 Supermarché', amount: 164, isChecked: true, date: '2026-12-02' },
      { label: '🧀 Marché', amount: 26, isChecked: true, date: '2026-12-04' },
      { label: '🥖 Boulangerie', amount: 8.4, isChecked: false, date: '2026-12-06' },
      { label: '🛒 Supermarché', amount: 38.9, isChecked: false, date: '2026-12-07' },
    ],
  },
  {
    name: '🍻 Sorties',
    initialBalance: 150,
    expenses: [
      { label: '🍕 Pizzeria', amount: 42, isChecked: true, date: '2026-12-03' },
      { label: '🎬 Cinéma', amount: 20, isChecked: false, date: '2026-12-05' },
    ],
  },
  { name: '🚆 Transport', initialBalance: 80, expenses: [] },
];

const STARTING_BALANCE = 3200;

/** Identifiants repris par le script de capture pour construire les URL. */
export const CURRENT_MONTH_ID = 'month-2026-12';
export const SIMULATION_ID = 'simulation-2027';

function buildDecemberPayload(): ApiMonthPayload {
  const checkedOutflows = sum(decemberOutflows.filter((o) => o.isChecked).map((o) => o.amount));
  const uncheckedOutflows = sum(decemberOutflows.filter((o) => !o.isChecked).map((o) => o.amount));
  const expenses = decemberBudgets.flatMap((b) => b.expenses);
  const checkedExpenses = sum(expenses.filter((e) => e.isChecked).map((e) => e.amount));
  // Ce qui reste à sortir des budgets : l’enveloppe, moins ce qui est déjà passé en banque.
  const budgetsStillToLeave = sum(
    decemberBudgets.map((b) => b.initialBalance - sum(b.expenses.filter((e) => e.isChecked).map((e) => e.amount))),
  );
  const currentBalance = round(STARTING_BALANCE - checkedOutflows - checkedExpenses);
  const forecastBalance = round(currentBalance - uncheckedOutflows - budgetsStillToLeave);
  const outflowId = sequence('outflow');
  const budgetId = sequence('budget');
  const expenseId = sequence('expense');
  const weeklyBudgets = decemberBudgets.map((b) => ({
    id: budgetId(),
    name: b.name,
    pendingFrom: null,
    isYearly: b.isYearly ?? false,
    initialBalance: b.initialBalance,
    expenses: b.expenses.map((e) => ({ id: expenseId(), ...e, date: `${e.date}T12:00:00.000Z` })),
  }));
  return {
    id: CURRENT_MONTH_ID,
    date: '2026-12-01T00:00:00.000Z',
    dashboard: {
      account: { currentBalance, forecastBalance },
      weeks: {
        weeklyBudgets: weeklyBudgets.map((b) => ({ weekId: b.id, weekName: b.name, initialBalance: b.initialBalance })),
      },
    },
    account: {
      id: 'account-demo',
      currentBalance,
      outflows: decemberOutflows.map((o) => ({ id: outflowId(), pendingFrom: null, isYearly: false, ...o })),
      weeklyBudgets,
    },
  };
}

export const months: MonthView[] = [mapApiMonthPayloadToView(buildDecemberPayload())];

/* ---------- Suivi des dépenses ---------- */

function buildSpendings(): InMemoryTrackedSpending[] {
  const id = sequence('spending');
  const at = (day: string, hour: string) => `${day}T${hour}:00.000Z`;
  const outflows = decemberOutflows
    .filter((o) => o.isChecked)
    .map((o, i) => ({ kind: 'outflow' as const, label: o.label, amount: o.amount, day: `2026-12-0${i + 1}`, hour: '08:00' }));
  const expenses = decemberBudgets.flatMap((b) =>
    b.expenses.map((e) => ({ kind: 'expense' as const, label: e.label, amount: e.amount, day: e.date, hour: '18:30' })),
  );
  return [...outflows, ...expenses].map(({ day, hour, ...rest }) => ({ id: id(), ...rest, day, occurredAt: at(day, hour) }));
}

export const spendings = buildSpendings();

/* ---------- Épargnes ---------- */

export const savingsAccounts: Array<Omit<SavingsAccountView, 'amount'>> = [
  {
    id: 'savings-livret-a',
    name: '🏦 Livret A',
    operations: [
      { id: 'op-1', type: 'deposit', amount: 3500, label: 'Solde d’ouverture', date: '2026-06-01' },
      { id: 'op-2', type: 'deposit', amount: 200, label: 'Virement mensuel', date: '2026-07-03' },
      { id: 'op-3', type: 'deposit', amount: 200, label: 'Virement mensuel', date: '2026-08-03' },
      { id: 'op-4', type: 'withdrawal', amount: 380, label: 'Réparation voiture', date: '2026-08-21' },
      { id: 'op-5', type: 'deposit', amount: 200, label: 'Virement mensuel', date: '2026-09-03' },
      { id: 'op-6', type: 'deposit', amount: 200, label: 'Virement mensuel', date: '2026-10-03' },
      { id: 'op-7', type: 'deposit', amount: 500, label: 'Prime', date: '2026-10-12' },
      { id: 'op-8', type: 'deposit', amount: 200, label: 'Virement mensuel', date: '2026-11-03' },
      { id: 'op-9', type: 'withdrawal', amount: 150, label: 'Trou de trésorerie', date: '2026-11-18' },
      { id: 'op-10', type: 'deposit', amount: 200, label: 'Virement mensuel', date: '2026-12-03' },
    ],
  },
  {
    id: 'savings-joint',
    name: '💑 Compte joint',
    operations: [
      { id: 'op-11', type: 'deposit', amount: 1200, label: null, date: '2026-09-01' },
      { id: 'op-12', type: 'deposit', amount: 150, label: null, date: '2026-10-01' },
      { id: 'op-13', type: 'deposit', amount: 150, label: null, date: '2026-11-01' },
      { id: 'op-14', type: 'deposit', amount: 150, label: null, date: '2026-12-01' },
    ],
  },
];

/* ---------- Économies et remboursements ---------- */

function project(
  id: string,
  category: ProjectView['category'],
  name: string,
  target: number,
  totalAmount: number,
): ProjectView {
  return {
    id,
    name,
    target,
    totalAmount,
    canRollback: totalAmount > 0,
    canReApply: false,
    canFinish: totalAmount >= target,
    category,
  };
}

export const projects: ProjectView[] = [
  project('project-holidays', 'saving', '🏖️ Vacances d’été', 1200, 750),
  project('project-laptop', 'saving', '💻 Ordinateur', 900, 750),
  project('project-bike', 'saving', '🚲 Vélo', 600, 0),
  project('project-car-repair', 'refund', '🔧 Réparation voiture', 380, 200),
];

/* ---------- Simulations ---------- */

function buildSimulation(): OverviewSimulationView {
  const newId = sequence('line');
  const draft = createOverviewDraft({ template: templates[0]!, yearly: yearlyOutflows, newId });
  const named = setOverviewName(setOverviewSalary(draft, 2600), '🏡 Année 2027');
  const withHolidays = addLine(named, { kind: 'budget', label: '✈️ Vacances', amount: 1200, months: [6], newId });
  return { id: SIMULATION_ID, ...withHolidays };
}

export const simulations: OverviewSimulationView[] = [buildSimulation()];
