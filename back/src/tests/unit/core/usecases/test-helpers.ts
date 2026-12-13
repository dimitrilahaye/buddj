import sinon from "sinon";

const idProviderStub = {
  get: sinon.stub(),
};

const dateProviderStub = {
  getNow: sinon.stub(),
};

const eventPublisherStub = {
  publish: sinon.stub(),
};

const labelUsageRepositoryStub = {
  findAll: sinon.stub(),
};

const trackedSpendingRepositoryStub = {
  save: sinon.stub(),
  deleteBySource: sinon.stub(),
  updateBySource: sinon.stub(),
  findBetween: sinon.stub(),
};

const savingsAccountRepositoryStub = {
  findAll: sinon.stub(),
  findById: sinon.stub(),
  saveOperation: sinon.stub(),
  deleteOperation: sinon.stub(),
};

const projectRepositoryStub = {
  getAllByCategory: sinon.stub(),
  getById: sinon.stub(),
  update: sinon.stub(),
  save: sinon.stub(),
  remove: sinon.stub(),
};

const monthRepositoryStub = {
  addExpenseToWeeklyBudget: sinon.stub(),
  addOutflow: sinon.stub(),
  addBudget: sinon.stub(),
  archive: sinon.stub(),
  unarchive: sinon.stub(),
  updateBudget: sinon.stub(),
  updateOutflow: sinon.stub(),
  delete: sinon.stub(),
  deleteExpense: sinon.stub(),
  deleteOutflow: sinon.stub(),
  manageExpensesChecking: sinon.stub(),
  manageOutflowsChecking: sinon.stub(),
  updateAccountBalanceAdjustment: sinon.stub(),
  save: sinon.stub(),
  findAllUnarchived: sinon.stub(),
  findAllArchived: sinon.stub(),
  getById: sinon.stub(),
  updateWeeklyBudgetCurrentBalance: sinon.stub(),
  getTransferableById: sinon.stub(),
  updateWeeklyBudgetInitialBalance: sinon.stub(),
  removeBudget: sinon.stub(),
  existsForCalendarMonth: sinon.stub(),
};

const monthlyTemplateRepositoryStub = {
  create: sinon.stub(),
  delete: sinon.stub(),
  getAll: sinon.stub(),
  getById: sinon.stub(),
  save: sinon.stub(),
};

const monthlyOutflowTemplateRepositoryStub = {
  getAllByTemplateId: sinon.stub(),
  deleteById: sinon.stub(),
  save: sinon.stub(),
};

const monthlyBudgetTemplateRepositoryStub = {
  getAllByTemplateId: sinon.stub(),
  deleteById: sinon.stub(),
  save: sinon.stub(),
};

const pendingDebitRepositoryStub = {
  getAll: sinon.stub(),
};

const yearlyOutflowRepositoryStub = {
  getAll: sinon.stub(),
  add: sinon.stub(),
  update: sinon.stub(),
  remove: sinon.stub(),
};

function resetStubs() {
  savingsAccountRepositoryStub.findAll.reset();
  savingsAccountRepositoryStub.findById.reset();
  savingsAccountRepositoryStub.saveOperation.reset();
  savingsAccountRepositoryStub.deleteOperation.reset();
  eventPublisherStub.publish.reset();
  labelUsageRepositoryStub.findAll.reset();
  trackedSpendingRepositoryStub.save.reset();
  trackedSpendingRepositoryStub.deleteBySource.reset();
  trackedSpendingRepositoryStub.updateBySource.reset();
  trackedSpendingRepositoryStub.findBetween.reset();
  monthRepositoryStub.addExpenseToWeeklyBudget.reset();
  monthRepositoryStub.addOutflow.reset();
  monthRepositoryStub.addBudget.reset();
  monthRepositoryStub.archive.reset();
  monthRepositoryStub.unarchive.reset();
  monthRepositoryStub.updateBudget.reset();
  monthRepositoryStub.updateOutflow.reset();
  monthRepositoryStub.delete.reset();
  monthRepositoryStub.deleteExpense.reset();
  monthRepositoryStub.deleteOutflow.reset();
  monthRepositoryStub.manageExpensesChecking.reset();
  monthRepositoryStub.manageOutflowsChecking.reset();
  monthRepositoryStub.updateAccountBalanceAdjustment.reset();
  monthRepositoryStub.save.reset();
  monthRepositoryStub.findAllUnarchived.reset();
  monthRepositoryStub.findAllArchived.reset();
  monthRepositoryStub.getById.reset();
  monthRepositoryStub.updateWeeklyBudgetCurrentBalance.reset();
  monthRepositoryStub.getTransferableById.reset();
  monthRepositoryStub.updateWeeklyBudgetInitialBalance.reset();
  monthRepositoryStub.removeBudget.reset();
  monthRepositoryStub.existsForCalendarMonth.reset();
  pendingDebitRepositoryStub.getAll.reset();
  yearlyOutflowRepositoryStub.getAll.reset();
  yearlyOutflowRepositoryStub.add.reset();
  yearlyOutflowRepositoryStub.update.reset();
  yearlyOutflowRepositoryStub.remove.reset();
  monthlyTemplateRepositoryStub.getById.reset();
  monthlyTemplateRepositoryStub.getAll.reset();
  monthlyTemplateRepositoryStub.save.reset();
  monthlyTemplateRepositoryStub.delete.reset();
  monthlyTemplateRepositoryStub.create.reset();
  monthlyOutflowTemplateRepositoryStub.getAllByTemplateId.reset();
  monthlyBudgetTemplateRepositoryStub.getAllByTemplateId.reset();
  monthlyOutflowTemplateRepositoryStub.deleteById.reset();
  monthlyBudgetTemplateRepositoryStub.deleteById.reset();
  monthlyOutflowTemplateRepositoryStub.save.reset();
  monthlyBudgetTemplateRepositoryStub.save.reset();
  idProviderStub.get.reset();
  dateProviderStub.getNow.reset();
  projectRepositoryStub.getAllByCategory.reset();
  projectRepositoryStub.getById.reset();
  projectRepositoryStub.update.reset();
  projectRepositoryStub.save.reset();
  projectRepositoryStub.remove.reset();
}

export {
  monthRepositoryStub,
  pendingDebitRepositoryStub,
  yearlyOutflowRepositoryStub,
  monthlyTemplateRepositoryStub,
  monthlyOutflowTemplateRepositoryStub,
  monthlyBudgetTemplateRepositoryStub,
  idProviderStub,
  dateProviderStub,
  projectRepositoryStub,
  eventPublisherStub,
  trackedSpendingRepositoryStub,
  labelUsageRepositoryStub,
  savingsAccountRepositoryStub,
  resetStubs,
};
