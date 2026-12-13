import UserRepository from "../providers/persistence/repositories/UserRepository.js";
import CreateNewMonth from "../core/usecases/month/CreateNewMonth.js";
import GetUnarchivedMonths from "../core/usecases/month/GetUnarchivedMonths.js";
import AddWeeklyExpense from "../core/usecases/month/AddWeeklyExpense.js";
import ManageExpensesChecking from "../core/usecases/month/ManageExpensesChecking.js";
import ManageOutflowsChecking from "../core/usecases/month/ManageOutflowsChecking.js";
import ArchiveMonth from "../core/usecases/month/ArchiveMonth.js";
import monthDto, { MonthDtoBuilder } from "../consumers/api/dtos/monthDto.js";
import yearlyOutflowsDto, {
  YearlyOutflowsDtoBuilder,
} from "../consumers/api/dtos/yearlyOutflowsDto.js";
import DeleteExpense from "../core/usecases/month/DeleteExpense.js";
import UpdateExpense from "../core/usecases/month/UpdateExpense.js";
import UpdateOutflow from "../core/usecases/month/UpdateOutflow.js";
import UpdateMonthlyOutflow from "../core/usecases/monthly-template/UpdateMonthlyOutflow.js";
import UpdateMonthlyBudget from "../core/usecases/monthly-template/UpdateMonthlyBudget.js";
import UpdateYearlyOutflow from "../core/usecases/yearly-saving/UpdateYearlyOutflow.js";
import updateOutflowDeserializer, {
  UpdateOutflowDeserializer,
} from "../consumers/api/deserializers/month/updateOutflow.js";
import updateMonthlyOutflowDeserializer, {
  UpdateMonthlyOutflowDeserializer,
} from "../consumers/api/deserializers/monthly-template/updateMonthlyOutflow.js";
import updateMonthlyBudgetDeserializer, {
  UpdateMonthlyBudgetDeserializer,
} from "../consumers/api/deserializers/monthly-template/updateMonthlyBudget.js";
import updateYearlyOutflowDeserializer, {
  UpdateYearlyOutflowDeserializer,
} from "../consumers/api/deserializers/yearly-saving/updateYearlyOutflow.js";
import DeleteOutflow from "../core/usecases/month/DeleteOutflow.js";
import AddOutflow from "../core/usecases/month/AddOutflow.js";
import GetArchivedMonths from "../core/usecases/month/GetArchivedMonths.js";
import UnarchiveMonth from "../core/usecases/month/UnarchiveMonth.js";
import DeleteMonth from "../core/usecases/month/DeleteMonth.js";
import TransferBalanceIntoMonth from "../core/usecases/month/TransferBalanceIntoMonth.js";
import addOutflowDeserializer, {
  AddOutflowDeserializer,
} from "../consumers/api/deserializers/month/addOutflow.js";
import addWeeklyExpenseDeserializer, {
  AddWeeklyExpenseDeserializer,
} from "../consumers/api/deserializers/month/addWeeklyExpense.js";
import archiveMonthDeserializer, {
  ArchiveMonthDeserializer,
} from "../consumers/api/deserializers/month/archiveMonth.js";
import deleteExpenseDeserializer, {
  DeleteExpenseDeserializer,
} from "../consumers/api/deserializers/month/deleteExpense.js";
import deleteMonthDeserializer, {
  DeleteMonthDeserializer,
} from "../consumers/api/deserializers/month/deleteMonth.js";
import deleteOutflowDeserializer, {
  DeleteOutflowDeserializer,
} from "../consumers/api/deserializers/month/deleteOutflow.js";
import monthCreationDeserializer, {
  MonthCreationDeserializer,
} from "../consumers/api/deserializers/month/monthCreation.js";
import unarchiveMonthDeserializer, {
  UnarchiveMonthDeserializer,
} from "../consumers/api/deserializers/month/unarchiveMonth.js";
import manageExpenseCheckingDeserializer, {
  ManageExpensesCheckingDeserializer,
} from "../consumers/api/deserializers/month/manageExpenseChecking.js";
import manageOutflowCheckingDeserializer, {
  ManageOutflowsCheckingDeserializer,
} from "../consumers/api/deserializers/month/manageOutflowChecking.js";
import deleteMonthlyTemplateDeserializer, {
  DeleteMonthlyTemplateDeserializer,
} from "../consumers/api/deserializers/monthly-template/deleteMonthlyTemplate.js";
import duplicateMonthlyTemplateDeserializer, {
  DuplicateMonthlyTemplateDeserializer,
} from "../consumers/api/deserializers/monthly-template/duplicateMonthlyTemplate.js";
import GetPendingDebits from "../core/usecases/month/GetPendingDebits.js";
import DuplicateMonthlyTemplate from "../core/usecases/monthly-template/DuplicateMonthlyTemplate.js";
import CreateMonthlyTemplate from "../core/usecases/monthly-template/CreateMonthlyTemplate.js";
import DeleteMonthlyTemplate from "../core/usecases/monthly-template/DeleteMonthlyTemplate.js";
import updateMonthlyTemplateDeserializer, {
  UpdateMonthlyTemplateDeserializer,
} from "../consumers/api/deserializers/monthly-template/updateMonthlyTemplate.js";
import deleteMonthlyOutflowDeserializer, {
  DeleteMonthlyOutflowDeserializer,
} from "../consumers/api/deserializers/monthly-template/deleteMonthlyOutflow.js";
import deleteMonthlyBudgetDeserializer, {
  DeleteMonthlyBudgetDeserializer,
} from "../consumers/api/deserializers/monthly-template/deleteMonthlyBudget.js";
import transferBalanceIntoMonthDeserializer, {
  TransferBalanceIntoMonthDeserializer,
} from "../consumers/api/deserializers/month/transferBalanceIntoMonth.js";
import addYearlyOutflowDeserializer, {
  AddYearlyOutflowDeserializer,
} from "../consumers/api/deserializers/yearly-saving/addYearlyOutflow.js";
import removeYearlyOutflowDeserializer, {
  RemoveYearlyOutflowDeserializer,
} from "../consumers/api/deserializers/yearly-saving/removeYearlyOutflow.js";
import GetYearlyOutflows from "../core/usecases/yearly-saving/GetYearlyOutflows.js";
import AddYearlyOutflow from "../core/usecases/yearly-saving/AddYearlyOutflow.js";
import RemoveYearlyOutflow from "../core/usecases/yearly-saving/RemoveYearlyOutflow.js";
import GetAllMonthlyTemplates from "../core/usecases/monthly-template/GetAllMonthlyTemplates.js";
import UpdateMonthlyTemplate from "../core/usecases/monthly-template/UpdateMonthlyTemplate.js";
import DeleteMonthlyOutflow from "../core/usecases/monthly-template/DeleteMonthlyOutflow.js";
import DeleteMonthlyBudget from "../core/usecases/monthly-template/DeleteMonthlyBudget.js";
import AddMonthlyBudget from "../core/usecases/monthly-template/AddMonthlyBudget.js";
import AddMonthlyOutflow from "../core/usecases/monthly-template/AddMonthlyOutflow.js";
import addMonthlyOutflowDeserializer, {
  AddMonthlyOutflowDeserializer,
} from "../consumers/api/deserializers/monthly-template/addMonthlyOutflow.js";
import addMonthlyBudgetDeserializer, {
  AddMonthlyBudgetDeserializer,
} from "../consumers/api/deserializers/monthly-template/addMonthlyBudget.js";
import AddBudget from "../core/usecases/month/AddBudget.js";
import addBudgetDeserializer, {
  AddBudgetDeserializer,
} from "../consumers/api/deserializers/month/addBudget.js";
import updateBudgetDeserializer, {
  UpdateBudgetDeserializer,
} from "../consumers/api/deserializers/month/updateBudget.js";
import UpdateBudget from "../core/usecases/month/UpdateBudget.js";
import CorrectCurrentBalance from "../core/usecases/month/CorrectCurrentBalance.js";
import correctCurrentBalanceDeserializer, {
  CorrectCurrentBalanceDeserializer,
} from "../consumers/api/deserializers/month/correctCurrentBalance.js";
import RemoveBudget from "../core/usecases/month/RemoveBudget.js";
import AddAmountProject from "../core/usecases/project/AddAmountProject.js";
import CreateProject from "../core/usecases/project/CreateProject.js";
import GetAllProjectsByCategory from "../core/usecases/project/GetAllProjectsByCategory.js";
import ReApplyProject from "../core/usecases/project/ReApplyProject.js";
import RemoveProject from "../core/usecases/project/RemoveProject.js";
import RollbackProject from "../core/usecases/project/RollbackProject.js";
import UpdateProject from "../core/usecases/project/UpdateProject.js";
import projectDto, {
  ProjectDtoBuilder,
} from "../consumers/api/dtos/projectDto.js";
import GetSpendingTracker from "../core/usecases/spending-tracker/GetSpendingTracker.js";
import SuggestLabels from "../core/usecases/label-suggestion/SuggestLabels.js";
import suggestLabelsDeserializer, {
  SuggestLabelsDeserializer,
} from "../consumers/api/deserializers/label-suggestion/suggestLabels.js";
import getSpendingTrackerDeserializer, {
  GetSpendingTrackerDeserializer,
} from "../consumers/api/deserializers/spending-tracker/getSpendingTracker.js";
import spendingTrackerDto, {
  SpendingTrackerDtoBuilder,
} from "../consumers/api/dtos/spendingTrackerDto.js";
import GetSavingsAccounts from "../core/usecases/savings-account/GetSavingsAccounts.js";
import AddSavingsAccountOperation from "../core/usecases/savings-account/AddSavingsAccountOperation.js";
import UpdateSavingsAccountOperation from "../core/usecases/savings-account/UpdateSavingsAccountOperation.js";
import DeleteSavingsAccountOperation from "../core/usecases/savings-account/DeleteSavingsAccountOperation.js";
import GetSavingsAccountTracker from "../core/usecases/savings-account/GetSavingsAccountTracker.js";
import {
  savingsAccountDto,
  SavingsAccountDtoBuilder,
  savingsAccountTrackerDto,
  SavingsAccountTrackerDtoBuilder,
} from "../consumers/api/dtos/savingsAccountDto.js";
import {
  addSavingsAccountOperationDeserializer,
  AddSavingsAccountOperationDeserializer,
  updateSavingsAccountOperationDeserializer,
  UpdateSavingsAccountOperationDeserializer,
  deleteSavingsAccountOperationDeserializer,
  DeleteSavingsAccountOperationDeserializer,
} from "../consumers/api/deserializers/savings-account/savingsAccountOperation.js";
import getSavingsAccountTrackerDeserializer, {
  GetSavingsAccountTrackerDeserializer,
} from "../consumers/api/deserializers/savings-account/getSavingsAccountTracker.js";
import GetOverviewSimulations from "../core/usecases/overview-simulation/GetOverviewSimulations.js";
import CreateOverviewSimulation from "../core/usecases/overview-simulation/CreateOverviewSimulation.js";
import UpdateOverviewSimulation from "../core/usecases/overview-simulation/UpdateOverviewSimulation.js";
import RemoveOverviewSimulation from "../core/usecases/overview-simulation/RemoveOverviewSimulation.js";
import overviewSimulationDto, {
  OverviewSimulationDtoBuilder,
} from "../consumers/api/dtos/overviewSimulationDto.js";
import { client, userRepository } from "./persistence.js";
import { dateProvider } from "./providers.js";
import DateProvider from "../core/ports/providers/DateProvider.js";
import * as usecases from "./usecases.js";
import { eventBus } from "./events.js";
import { registerSubscriptions } from "./subscriptions.js";

registerSubscriptions(eventBus, usecases);

export type Deps = {
  userRepository: UserRepository;
  dateProvider: DateProvider;
  projectDto: ProjectDtoBuilder;
  monthDto: MonthDtoBuilder;
  spendingTrackerDto: SpendingTrackerDtoBuilder;
  yearlyOutflowsDto: YearlyOutflowsDtoBuilder;
  deleteMonthlyOutflowUsecase: DeleteMonthlyOutflow;
  deleteMonthlyBudgetUsecase: DeleteMonthlyBudget;
  updateMonthlyTemplateUsecase: UpdateMonthlyTemplate;
  deleteMonthlyTemplateUsecase: DeleteMonthlyTemplate;
  createMonthlyTemplateUsecase: CreateMonthlyTemplate;
  duplicateMonthlyTemplateUsecase: DuplicateMonthlyTemplate;
  getPendingDebitsUsecase: GetPendingDebits;
  getAllMonthlyTemplatesUsecase: GetAllMonthlyTemplates;
  createNewMonthUsecase: CreateNewMonth;
  getUnarchivedMonthsUsecase: GetUnarchivedMonths;
  addWeeklyExpenseUsecase: AddWeeklyExpense;
  manageExpensesCheckingUsecase: ManageExpensesChecking;
  manageOutflowsCheckingUsecase: ManageOutflowsChecking;
  archiveMonthUsecase: ArchiveMonth;
  deleteExpenseUsecase: DeleteExpense;
  updateExpenseUsecase: UpdateExpense;
  updateOutflowUsecase: UpdateOutflow;
  updateMonthlyOutflowUsecase: UpdateMonthlyOutflow;
  updateMonthlyBudgetUsecase: UpdateMonthlyBudget;
  updateYearlyOutflowUsecase: UpdateYearlyOutflow;
  deleteOutflowUsecase: DeleteOutflow;
  addOutflowUsecase: AddOutflow;
  addBudgetUsecase: AddBudget;
  removeBudgetUsecase: RemoveBudget;
  updateBudgetUsecase: UpdateBudget;
  correctCurrentBalanceUsecase: CorrectCurrentBalance;
  getArchivedMonthsUsecase: GetArchivedMonths;
  unarchiveMonthUsecase: UnarchiveMonth;
  deleteMonthUsecase: DeleteMonth;
  addMonthlyOutflowUsecase: AddMonthlyOutflow;
  addMonthlyBudgetUsecase: AddMonthlyBudget;
  transferBalanceIntoMonthUsecase: TransferBalanceIntoMonth;
  getYearlyOutflowsUsecase: GetYearlyOutflows;
  addYearlyOutflowUsecase: AddYearlyOutflow;
  removeYearlyOutflowUsecase: RemoveYearlyOutflow;
  addAmountProjectUsecase: AddAmountProject;
  createProjectUsecase: CreateProject;
  getAllProjectsByCategoryUsecase: GetAllProjectsByCategory;
  reApplyProjectUsecase: ReApplyProject;
  removeProjectUsecase: RemoveProject;
  rollbackProjectUsecase: RollbackProject;
  updateProjectUsecase: UpdateProject;
  getSpendingTrackerUsecase: GetSpendingTracker;
  suggestLabelsUsecase: SuggestLabels;
  getSavingsAccountsUsecase: GetSavingsAccounts;
  addSavingsAccountOperationUsecase: AddSavingsAccountOperation;
  updateSavingsAccountOperationUsecase: UpdateSavingsAccountOperation;
  deleteSavingsAccountOperationUsecase: DeleteSavingsAccountOperation;
  getSavingsAccountTrackerUsecase: GetSavingsAccountTracker;
  savingsAccountDto: SavingsAccountDtoBuilder;
  savingsAccountTrackerDto: SavingsAccountTrackerDtoBuilder;
  addSavingsAccountOperationDeserializer: AddSavingsAccountOperationDeserializer;
  updateSavingsAccountOperationDeserializer: UpdateSavingsAccountOperationDeserializer;
  deleteSavingsAccountOperationDeserializer: DeleteSavingsAccountOperationDeserializer;
  getSavingsAccountTrackerDeserializer: GetSavingsAccountTrackerDeserializer;
  getOverviewSimulationsUsecase: GetOverviewSimulations;
  createOverviewSimulationUsecase: CreateOverviewSimulation;
  updateOverviewSimulationUsecase: UpdateOverviewSimulation;
  removeOverviewSimulationUsecase: RemoveOverviewSimulation;
  overviewSimulationDto: OverviewSimulationDtoBuilder;
  addOutflowDeserializer: AddOutflowDeserializer;
  addBudgetDeserializer: AddBudgetDeserializer;
  updateBudgetDeserializer: UpdateBudgetDeserializer;
  correctCurrentBalanceDeserializer: CorrectCurrentBalanceDeserializer;
  addWeeklyExpenseDeserializer: AddWeeklyExpenseDeserializer;
  archiveMonthDeserializer: ArchiveMonthDeserializer;
  deleteExpenseDeserializer: DeleteExpenseDeserializer;
  deleteMonthDeserializer: DeleteMonthDeserializer;
  deleteOutflowDeserializer: DeleteOutflowDeserializer;
  manageExpenseCheckingDeserializer: ManageExpensesCheckingDeserializer;
  manageOutflowCheckingDeserializer: ManageOutflowsCheckingDeserializer;
  monthCreationDeserializer: MonthCreationDeserializer;
  unarchiveMonthDeserializer: UnarchiveMonthDeserializer;
  transferBalanceIntoMonthDeserializer: TransferBalanceIntoMonthDeserializer;
  addYearlyOutflowDeserializer: AddYearlyOutflowDeserializer;
  removeYearlyOutflowDeserializer: RemoveYearlyOutflowDeserializer;
  updateMonthlyTemplateDeserializer: UpdateMonthlyTemplateDeserializer;
  deleteMonthlyTemplateDeserializer: DeleteMonthlyTemplateDeserializer;
  duplicateMonthlyTemplateDeserializer: DuplicateMonthlyTemplateDeserializer;
  deleteMonthlyOutflowDeserializer: DeleteMonthlyOutflowDeserializer;
  deleteMonthlyBudgetDeserializer: DeleteMonthlyBudgetDeserializer;
  addMonthlyOutflowDeserializer: AddMonthlyOutflowDeserializer;
  addMonthlyBudgetDeserializer: AddMonthlyBudgetDeserializer;
  getSpendingTrackerDeserializer: GetSpendingTrackerDeserializer;
  suggestLabelsDeserializer: SuggestLabelsDeserializer;
  updateOutflowDeserializer: UpdateOutflowDeserializer;
  updateMonthlyOutflowDeserializer: UpdateMonthlyOutflowDeserializer;
  updateMonthlyBudgetDeserializer: UpdateMonthlyBudgetDeserializer;
  updateYearlyOutflowDeserializer: UpdateYearlyOutflowDeserializer;
};

export default {
  ...usecases,
  dbClient: client,
  userRepository,
  dateProvider,
  monthDto,
  spendingTrackerDto,
  yearlyOutflowsDto,
  projectDto,
  addOutflowDeserializer,
  addBudgetDeserializer,
  updateBudgetDeserializer,
  correctCurrentBalanceDeserializer,
  addWeeklyExpenseDeserializer,
  archiveMonthDeserializer,
  deleteExpenseDeserializer,
  deleteMonthDeserializer,
  deleteOutflowDeserializer,
  manageExpenseCheckingDeserializer,
  manageOutflowCheckingDeserializer,
  monthCreationDeserializer,
  unarchiveMonthDeserializer,
  transferBalanceIntoMonthDeserializer,
  addYearlyOutflowDeserializer,
  removeYearlyOutflowDeserializer,
  updateMonthlyTemplateDeserializer,
  deleteMonthlyTemplateDeserializer,
  duplicateMonthlyTemplateDeserializer,
  deleteMonthlyOutflowDeserializer,
  deleteMonthlyBudgetDeserializer,
  addMonthlyOutflowDeserializer,
  addMonthlyBudgetDeserializer,
  getSpendingTrackerDeserializer,
  suggestLabelsDeserializer,
  updateOutflowDeserializer,
  updateMonthlyOutflowDeserializer,
  updateMonthlyBudgetDeserializer,
  updateYearlyOutflowDeserializer,
  savingsAccountDto,
  savingsAccountTrackerDto,
  addSavingsAccountOperationDeserializer,
  updateSavingsAccountOperationDeserializer,
  deleteSavingsAccountOperationDeserializer,
  getSavingsAccountTrackerDeserializer,
  overviewSimulationDto,
} as const;
