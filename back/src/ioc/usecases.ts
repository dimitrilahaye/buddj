import AddBudget from "../core/usecases/month/AddBudget.js";
import AddOutflow from "../core/usecases/month/AddOutflow.js";
import AddWeeklyExpense from "../core/usecases/month/AddWeeklyExpense.js";
import ArchiveMonth from "../core/usecases/month/ArchiveMonth.js";
import CreateNewMonth from "../core/usecases/month/CreateNewMonth.js";
import DeleteExpense from "../core/usecases/month/DeleteExpense.js";
import DeleteMonth from "../core/usecases/month/DeleteMonth.js";
import DeleteOutflow from "../core/usecases/month/DeleteOutflow.js";
import GetArchivedMonths from "../core/usecases/month/GetArchivedMonths.js";
import GetUnarchivedMonths from "../core/usecases/month/GetUnarchivedMonths.js";
import ManageExpensesChecking from "../core/usecases/month/ManageExpensesChecking.js";
import ManageOutflowsChecking from "../core/usecases/month/ManageOutflowsChecking.js";
import RemoveBudget from "../core/usecases/month/RemoveBudget.js";
import TransferBalanceIntoMonth from "../core/usecases/month/TransferBalanceIntoMonth.js";
import UnarchiveMonth from "../core/usecases/month/UnarchiveMonth.js";
import UpdateBudget from "../core/usecases/month/UpdateBudget.js";
import CorrectCurrentBalance from "../core/usecases/month/CorrectCurrentBalance.js";
import UpdateExpense from "../core/usecases/month/UpdateExpense.js";
import UpdateOutflow from "../core/usecases/month/UpdateOutflow.js";
import UpdateMonthlyOutflow from "../core/usecases/monthly-template/UpdateMonthlyOutflow.js";
import UpdateMonthlyBudget from "../core/usecases/monthly-template/UpdateMonthlyBudget.js";
import UpdateYearlyOutflow from "../core/usecases/yearly-saving/UpdateYearlyOutflow.js";
import UpdateTrackedSpending from "../core/usecases/spending-tracker/UpdateTrackedSpending.js";
import AddMonthlyBudget from "../core/usecases/monthly-template/AddMonthlyBudget.js";
import AddMonthlyOutflow from "../core/usecases/monthly-template/AddMonthlyOutflow.js";
import DeleteMonthlyBudget from "../core/usecases/monthly-template/DeleteMonthlyBudget.js";
import DeleteMonthlyOutflow from "../core/usecases/monthly-template/DeleteMonthlyOutflow.js";
import GetAllMonthlyTemplates from "../core/usecases/monthly-template/GetAllMonthlyTemplates.js";
import UpdateMonthlyTemplate from "../core/usecases/monthly-template/UpdateMonthlyTemplate.js";
import GetPendingDebits from "../core/usecases/month/GetPendingDebits.js";
import DuplicateMonthlyTemplate from "../core/usecases/monthly-template/DuplicateMonthlyTemplate.js";
import CreateMonthlyTemplate from "../core/usecases/monthly-template/CreateMonthlyTemplate.js";
import DeleteMonthlyTemplate from "../core/usecases/monthly-template/DeleteMonthlyTemplate.js";
import AddAmountProject from "../core/usecases/project/AddAmountProject.js";
import CreateProject from "../core/usecases/project/CreateProject.js";
import GetAllProjectsByCategory from "../core/usecases/project/GetAllProjectsByCategory.js";
import ReApplyProject from "../core/usecases/project/ReApplyProject.js";
import RemoveProject from "../core/usecases/project/RemoveProject.js";
import RollbackProject from "../core/usecases/project/RollbackProject.js";
import UpdateProject from "../core/usecases/project/UpdateProject.js";
import AddYearlyOutflow from "../core/usecases/yearly-saving/AddYearlyOutflow.js";
import GetYearlyOutflows from "../core/usecases/yearly-saving/GetYearlyOutflows.js";
import RemoveYearlyOutflow from "../core/usecases/yearly-saving/RemoveYearlyOutflow.js";
import TrackSpending from "../core/usecases/spending-tracker/TrackSpending.js";
import UntrackSpending from "../core/usecases/spending-tracker/UntrackSpending.js";
import GetSpendingTracker from "../core/usecases/spending-tracker/GetSpendingTracker.js";
import SuggestLabels from "../core/usecases/label-suggestion/SuggestLabels.js";
import GetSavingsAccounts from "../core/usecases/savings-account/GetSavingsAccounts.js";
import AddSavingsAccountOperation from "../core/usecases/savings-account/AddSavingsAccountOperation.js";
import UpdateSavingsAccountOperation from "../core/usecases/savings-account/UpdateSavingsAccountOperation.js";
import DeleteSavingsAccountOperation from "../core/usecases/savings-account/DeleteSavingsAccountOperation.js";
import GetSavingsAccountTracker from "../core/usecases/savings-account/GetSavingsAccountTracker.js";
import GetOverviewSimulations from "../core/usecases/overview-simulation/GetOverviewSimulations.js";
import CreateOverviewSimulation from "../core/usecases/overview-simulation/CreateOverviewSimulation.js";
import UpdateOverviewSimulation from "../core/usecases/overview-simulation/UpdateOverviewSimulation.js";
import RemoveOverviewSimulation from "../core/usecases/overview-simulation/RemoveOverviewSimulation.js";
import { eventBus } from "./events.js";
import {
  monthRepository,
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  pendingDebitRepository,
  yearlyOutflowRepository,
  projectRepository,
  trackedSpendingRepository,
  labelUsageRepository,
  savingsAccountRepository,
  overviewSimulationRepository,
} from "./persistence.js";
import {
  monthFactory,
  idProvider,
  dateProvider,
  monthlyOutflowFactory,
  monthlyBudgetFactory,
  weeklyExpenseFactory,
  outflowFactory,
  budgetFactory,
  yearlySavingFactory,
  projectFactory,
} from "./providers.js";

const createNewMonthUsecase = new CreateNewMonth(monthRepository, monthFactory);

const getUnarchivedMonthsUsecase = new GetUnarchivedMonths(monthRepository);

const getArchivedMonthsUsecase = new GetArchivedMonths(monthRepository);

const manageExpensesCheckingUsecase = new ManageExpensesChecking(
  monthRepository,
  dateProvider
);

const manageOutflowsCheckingUsecase = new ManageOutflowsChecking(
  monthRepository,
  eventBus,
  dateProvider
);

const getAllMonthlyTemplatesUsecase = new GetAllMonthlyTemplates(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  dateProvider
);

const updateMonthlyTemplateUsecase = new UpdateMonthlyTemplate(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  dateProvider
);

const createMonthlyTemplateUsecase = new CreateMonthlyTemplate(
  monthlyTemplateRepository,
  idProvider,
  dateProvider
);

const getPendingDebitsUsecase = new GetPendingDebits(pendingDebitRepository);

const duplicateMonthlyTemplateUsecase = new DuplicateMonthlyTemplate(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  idProvider,
  dateProvider
);

const deleteMonthlyTemplateUsecase = new DeleteMonthlyTemplate(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  dateProvider
);

const deleteMonthlyOutflowUsecase = new DeleteMonthlyOutflow(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  dateProvider
);

const deleteMonthlyBudgetUsecase = new DeleteMonthlyBudget(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  dateProvider
);

const addMonthlyOutflowUsecase = new AddMonthlyOutflow(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  monthlyOutflowFactory,
  dateProvider
);

const addMonthlyBudgetUsecase = new AddMonthlyBudget(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  monthlyBudgetFactory,
  dateProvider
);

const addWeeklyExpenseUsecase = new AddWeeklyExpense(
  weeklyExpenseFactory,
  monthRepository,
  eventBus,
  dateProvider
);

const archiveMonthUsecase = new ArchiveMonth(monthRepository);

const unarchiveMonthUsecase = new UnarchiveMonth(monthRepository);

const deleteMonthUsecase = new DeleteMonth(monthRepository);

const deleteExpenseUsecase = new DeleteExpense(monthRepository, eventBus);

const updateExpenseUsecase = new UpdateExpense(monthRepository, eventBus);

const updateOutflowUsecase = new UpdateOutflow(monthRepository, eventBus);

const updateMonthlyOutflowUsecase = new UpdateMonthlyOutflow(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  dateProvider
);

const updateMonthlyBudgetUsecase = new UpdateMonthlyBudget(
  monthlyTemplateRepository,
  monthlyOutflowTemplateRepository,
  monthlyBudgetTemplateRepository,
  dateProvider
);

const updateYearlyOutflowUsecase = new UpdateYearlyOutflow(
  yearlyOutflowRepository
);

const updateTrackedSpendingUsecase = new UpdateTrackedSpending(
  trackedSpendingRepository
);

const deleteOutflowUsecase = new DeleteOutflow(monthRepository, eventBus);

const addOutflowUsecase = new AddOutflow(outflowFactory, monthRepository);

const addBudgetUsecase = new AddBudget(budgetFactory, monthRepository);

const removeBudgetUsecase = new RemoveBudget(monthRepository);

const updateBudgetUsecase = new UpdateBudget(monthRepository);

const correctCurrentBalanceUsecase = new CorrectCurrentBalance(monthRepository);

const transferBalanceIntoMonthUsecase = new TransferBalanceIntoMonth(
  monthRepository
);

const getYearlyOutflowsUsecase = new GetYearlyOutflows(yearlyOutflowRepository);

const addYearlyOutflowUsecase = new AddYearlyOutflow(
  yearlyOutflowRepository,
  yearlySavingFactory
);

const removeYearlyOutflowUsecase = new RemoveYearlyOutflow(
  yearlyOutflowRepository
);

const addAmountProjectUsecase = new AddAmountProject(
  projectRepository,
  dateProvider
);

const createProjectUsecase = new CreateProject(
  projectRepository,
  projectFactory
);

const getAllProjectsByCategoryUsecase = new GetAllProjectsByCategory(
  projectRepository
);

const reApplyProjectUsecase = new ReApplyProject(projectRepository);

const removeProjectUsecase = new RemoveProject(projectRepository);

const rollbackProjectUsecase = new RollbackProject(projectRepository);

const updateProjectUsecase = new UpdateProject(projectRepository);

const trackSpendingUsecase = new TrackSpending(
  idProvider,
  trackedSpendingRepository
);

const untrackSpendingUsecase = new UntrackSpending(trackedSpendingRepository);

const getSpendingTrackerUsecase = new GetSpendingTracker(
  trackedSpendingRepository
);

const suggestLabelsUsecase = new SuggestLabels(labelUsageRepository);

const getSavingsAccountsUsecase = new GetSavingsAccounts(
  savingsAccountRepository
);

const addSavingsAccountOperationUsecase = new AddSavingsAccountOperation(
  idProvider,
  savingsAccountRepository
);

const updateSavingsAccountOperationUsecase = new UpdateSavingsAccountOperation(
  savingsAccountRepository
);

const deleteSavingsAccountOperationUsecase = new DeleteSavingsAccountOperation(
  savingsAccountRepository
);

const getSavingsAccountTrackerUsecase = new GetSavingsAccountTracker(
  savingsAccountRepository
);

const getOverviewSimulationsUsecase = new GetOverviewSimulations(
  overviewSimulationRepository
);

const createOverviewSimulationUsecase = new CreateOverviewSimulation(
  idProvider,
  overviewSimulationRepository
);

const updateOverviewSimulationUsecase = new UpdateOverviewSimulation(
  overviewSimulationRepository
);

const removeOverviewSimulationUsecase = new RemoveOverviewSimulation(
  overviewSimulationRepository
);

export {
  createNewMonthUsecase,
  getUnarchivedMonthsUsecase,
  getArchivedMonthsUsecase,
  manageExpensesCheckingUsecase,
  manageOutflowsCheckingUsecase,
  getAllMonthlyTemplatesUsecase,
  updateMonthlyTemplateUsecase,
  deleteMonthlyTemplateUsecase,
  createMonthlyTemplateUsecase,
  duplicateMonthlyTemplateUsecase,
  getPendingDebitsUsecase,
  deleteMonthlyOutflowUsecase,
  deleteMonthlyBudgetUsecase,
  addMonthlyOutflowUsecase,
  addMonthlyBudgetUsecase,
  addWeeklyExpenseUsecase,
  archiveMonthUsecase,
  unarchiveMonthUsecase,
  deleteMonthUsecase,
  deleteExpenseUsecase,
  updateExpenseUsecase,
  updateOutflowUsecase,
  updateMonthlyOutflowUsecase,
  updateMonthlyBudgetUsecase,
  updateYearlyOutflowUsecase,
  updateTrackedSpendingUsecase,
  deleteOutflowUsecase,
  addOutflowUsecase,
  addBudgetUsecase,
  removeBudgetUsecase,
  updateBudgetUsecase,
  correctCurrentBalanceUsecase,
  transferBalanceIntoMonthUsecase,
  getYearlyOutflowsUsecase,
  addYearlyOutflowUsecase,
  removeYearlyOutflowUsecase,
  addAmountProjectUsecase,
  createProjectUsecase,
  getAllProjectsByCategoryUsecase,
  reApplyProjectUsecase,
  removeProjectUsecase,
  rollbackProjectUsecase,
  updateProjectUsecase,
  trackSpendingUsecase,
  untrackSpendingUsecase,
  getSpendingTrackerUsecase,
  suggestLabelsUsecase,
  getSavingsAccountsUsecase,
  addSavingsAccountOperationUsecase,
  updateSavingsAccountOperationUsecase,
  deleteSavingsAccountOperationUsecase,
  getSavingsAccountTrackerUsecase,
  getOverviewSimulationsUsecase,
  createOverviewSimulationUsecase,
  updateOverviewSimulationUsecase,
  removeOverviewSimulationUsecase,
};
