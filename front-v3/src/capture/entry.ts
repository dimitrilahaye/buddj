/**
 * Point d’entrée des captures d’écran (`vite --mode capture`) : la vraie app,
 * branchée sur des adapters en mémoire remplis de données fictives. Jamais inclus dans le build.
 */
import '../../styles.css';
import '../register-components.js';
import { createAuthServiceFromInMemory } from '../adapters/auth-service-from-in-memory.js';
import { createMonthServiceFromInMemory } from '../adapters/month-service-from-in-memory.js';
import { createOverviewSimulationServiceFromInMemory } from '../adapters/overview-simulation-service-from-in-memory.js';
import { createSavingsAccountServiceFromInMemory } from '../adapters/savings-account-service-from-in-memory.js';
import { createSpendingTrackerServiceFromInMemory } from '../adapters/spending-tracker-service-from-in-memory.js';
import { createTemplateServiceFromInMemory } from '../adapters/template-service-from-in-memory.js';
import { createYearlyOutflowsServiceFromInMemory } from '../adapters/yearly-outflows-service-from-in-memory.js';
import { bootstrap } from '../bootstrap.js';
import { createProjectServiceFromFixtures } from './project-service-from-fixtures.js';
import {
  months,
  projects,
  savingsAccounts,
  simulations,
  spendings,
  templates,
  yearlyOutflows,
} from './fixtures.js';

bootstrap({
  config: { apiUrl: '' },
  authService: createAuthServiceFromInMemory(true),
  monthService: createMonthServiceFromInMemory({ months }),
  templateService: createTemplateServiceFromInMemory({ templates }),
  yearlyOutflowsService: createYearlyOutflowsServiceFromInMemory({ initial: yearlyOutflows }),
  projectService: createProjectServiceFromFixtures({ projects }),
  spendingTrackerService: createSpendingTrackerServiceFromInMemory({ spendings }),
  savingsAccountService: createSavingsAccountServiceFromInMemory({ accounts: savingsAccounts }),
  overviewSimulationService: createOverviewSimulationServiceFromInMemory({ simulations }),
});
