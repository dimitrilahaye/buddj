/**
 * Configuration du routeur : routes et mois par défaut.
 * Partagé entre main.ts et les tests pour utiliser le même router.
 */
import './components/screens/buddj-screen-home.js';
import './components/screens/buddj-screen-recurring.js';
import './components/screens/buddj-screen-new-month.js';
import './components/screens/buddj-screen-savings.js';
import './components/screens/buddj-screen-reimbursements.js';
import './components/screens/buddj-screen-templates.js';
import './components/screens/buddj-screen-template-detail.js';
import './components/screens/buddj-screen-annual-outflows.js';
import './components/screens/buddj-screen-archived.js';
import './components/screens/buddj-screen-spending-tracker.js';
import './components/screens/buddj-screen-overview.js';
import './components/screens/buddj-screen-overview-simulations.js';
import './components/screens/buddj-screen-savings-accounts.js';
import './components/screens/buddj-screen-savings-tracker.js';
import type { DefaultRoute, LeaveGuard, RouteContext, RouteDef } from './router.js';
import type { AuthStore } from './application/auth/auth-store.js';
import type { ArchivedMonthStore } from './application/month/archived-month-store.js';
import type { MonthStore } from './application/month/month-store.js';
import type { TemplatesStore } from './application/template/templates-store.js';
import type { YearlyOutflowsStore } from './application/yearly-outflows/yearly-outflows-store.js';
import type { TemplateService } from './application/template/template-service.js';
import type { BuddjScreenNewMonth } from './components/screens/buddj-screen-new-month.js';
import type { BuddjScreenArchived } from './components/screens/buddj-screen-archived.js';
import type { BuddjScreenSpendingTracker } from './components/screens/buddj-screen-spending-tracker.js';
import type { BuddjScreenOverview } from './components/screens/buddj-screen-overview.js';
import type { BuddjScreenOverviewSimulations } from './components/screens/buddj-screen-overview-simulations.js';
import type { OverviewSimulationsStore } from './application/overview/overview-simulations-store.js';
import type { SpendingTrackerStore } from './application/spending-tracker/spending-tracker-store.js';
import type { BuddjScreenSavingsAccounts } from './components/screens/buddj-screen-savings-accounts.js';
import type { BuddjScreenSavingsTracker } from './components/screens/buddj-screen-savings-tracker.js';
import type { SavingsAccountsStore } from './application/savings-account/savings-accounts-store.js';
import type { SavingsTrackerStore } from './application/savings-account/savings-tracker-store.js';
import type { BuddjScreenTemplates } from './components/screens/buddj-screen-templates.js';
import type { BuddjScreenTemplateDetail } from './components/screens/buddj-screen-template-detail.js';
import type { BuddjScreenAnnualOutflows } from './components/screens/buddj-screen-annual-outflows.js';
import type { SavingsStore } from './application/project/savings-store.js';
import type { ReimbursementsStore } from './application/project/reimbursements-store.js';
import type { BuddjScreenSavings } from './components/screens/buddj-screen-savings.js';
import type { BuddjScreenReimbursements } from './components/screens/buddj-screen-reimbursements.js';
import { BuddjScreenHome } from './components/screens/buddj-screen-home.js';
import { BuddjScreenBudgets } from './components/screens/buddj-screen-budgets.js';
import { DEFAULT_ROUTE_MONTH_PLACEHOLDER_ID } from './default-route-month-placeholder.js';

export const DEFAULT_MONTH_ID = DEFAULT_ROUTE_MONTH_PLACEHOLDER_ID;

export const DEFAULT_ROUTE: DefaultRoute = { name: 'home', path: '/' };

function mountBudgetsForMonthId(
  ctx: RouteContext,
  monthStore: MonthStore,
  monthId: string
): void {
  const el = new BuddjScreenBudgets();
  el.init({ monthStore });
  ctx.outlet.replaceChildren(el);
  monthStore.emitAction('syncCurrentMonthToRouteId', { monthId });
}

function wrapGuard(authStore: AuthStore, redirectToHome: () => void, handle: RouteDef['handle']): RouteDef['handle'] {
  return (ctx) => {
    if (!authStore.getIsAuthenticated()) {
      redirectToHome();
      return;
    }
    return handle(ctx);
  };
}

export function createRoutes({
  authStore,
  monthStore,
  archivedMonthStore,
  templatesStore,
  yearlyOutflowsStore,
  savingsStore,
  reimbursementsStore,
  spendingTrackerStore,
  savingsAccountsStore,
  savingsTrackerStore,
  overviewSimulationsStore,
  templateService,
  navigateToPath,
  replacePath,
  setLeaveGuard,
  redirectToHome,
}: {
  authStore: AuthStore;
  monthStore: MonthStore;
  archivedMonthStore: ArchivedMonthStore;
  templatesStore: TemplatesStore;
  yearlyOutflowsStore: YearlyOutflowsStore;
  savingsStore: SavingsStore;
  reimbursementsStore: ReimbursementsStore;
  spendingTrackerStore: SpendingTrackerStore;
  savingsAccountsStore: SavingsAccountsStore;
  savingsTrackerStore: SavingsTrackerStore;
  overviewSimulationsStore: OverviewSimulationsStore;
  templateService: TemplateService;
  navigateToPath: (path: string) => void;
  replacePath: (path: string) => void;
  setLeaveGuard: (guard: LeaveGuard | null) => void;
  redirectToHome: () => void;
}): RouteDef[] {
  return [
    {
      name: 'home',
      pattern: '/',
      handle(ctx) {
        const el = document.createElement('buddj-screen-home') as BuddjScreenHome;
        el.init({ store: authStore });
        ctx.outlet.replaceChildren(el);
      },
    },
    {
      name: 'spending-tracker',
      pattern: '/spending-tracker',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-spending-tracker') as BuddjScreenSpendingTracker;
        el.init({ spendingTrackerStore });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'overview',
      pattern: '/overview',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-overview-simulations') as BuddjScreenOverviewSimulations;
        el.init({ overviewSimulationsStore, navigateToPath });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'overview-new',
      pattern: '/overview/new',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-overview') as BuddjScreenOverview;
        el.init({ overviewSimulationsStore, simulationId: null, navigateToPath, replacePath, setLeaveGuard });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'overview-simulation',
      pattern: '/overview/:simulationId',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-overview') as BuddjScreenOverview;
        el.init({
          overviewSimulationsStore,
          simulationId: ctx.params.simulationId ?? null,
          navigateToPath,
          replacePath,
          setLeaveGuard,
        });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'savings-accounts',
      pattern: '/savings-accounts',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-savings-accounts') as BuddjScreenSavingsAccounts;
        el.init({ savingsAccountsStore });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'savings-tracker',
      pattern: '/savings-tracker',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-savings-tracker') as BuddjScreenSavingsTracker;
        el.init({ savingsAccountsStore, savingsTrackerStore });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'new-month',
      pattern: '/new-month',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-new-month') as BuddjScreenNewMonth;
        el.init({
          templateService,
          monthStore,
          yearlyOutflowsStore,
          navigateToPath,
          setLeaveGuard,
        });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'archived',
      pattern: '/archived',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-archived') as BuddjScreenArchived;
        el.init({ archivedMonthStore });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'savings',
      pattern: '/savings',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-savings') as BuddjScreenSavings;
        el.init({ savingsStore, monthStore });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'reimbursements',
      pattern: '/reimbursements',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-reimbursements') as BuddjScreenReimbursements;
        el.init({ reimbursementsStore, monthStore });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'template-detail',
      pattern: '/templates/:id',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-template-detail') as BuddjScreenTemplateDetail;
        el.init({ templatesStore, templateId: ctx.params.id ?? '', navigateToPath });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'templates',
      pattern: '/templates',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-templates') as BuddjScreenTemplates;
        el.init({ templatesStore, navigateToPath });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'annual-outflows',
      pattern: '/annual-outflows',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-annual-outflows') as BuddjScreenAnnualOutflows;
        el.init({ yearlyOutflowsStore });
        ctx.outlet.replaceChildren(el);
      }),
    },
    {
      name: 'outflows',
      pattern: '/outflows/:monthId',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const el = document.createElement('buddj-screen-recurring') as HTMLElement & {
          init: (i: { monthStore: MonthStore }) => void;
        };
        el.init({ monthStore });
        ctx.outlet.replaceChildren(el);
        const main = document.getElementById('recurring');
        if (main) main.setAttribute('data-month-id', ctx.params.monthId ?? '');
        monthStore.emitAction('syncCurrentMonthToRouteId', { monthId: ctx.params.monthId ?? '' });
      }),
    },
    {
      name: 'budgets-month',
      pattern: '/budgets/:monthId',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        mountBudgetsForMonthId(ctx, monthStore, ctx.params.monthId ?? '');
      }),
    },
    {
      /** Sans segment mois : URL canonique `/budgets/:id` (id store ou défaut). */
      name: 'budgets',
      pattern: '/budgets',
      handle: wrapGuard(authStore, redirectToHome, (ctx) => {
        const id = monthStore.getCurrentMonthIdForNav() || DEFAULT_MONTH_ID;
        const suffix = `${window.location.search}${window.location.hash}`;
        window.history.replaceState(null, '', `/budgets/${id}${suffix}`);
        mountBudgetsForMonthId(ctx, monthStore, id);
      }),
    },
  ];
}
