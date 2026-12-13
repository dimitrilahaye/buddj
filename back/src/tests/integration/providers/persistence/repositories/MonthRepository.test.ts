import { afterEach } from "mocha";
import { clearDB } from "../../test-helpers.js";
import expect from "../../../../test-helpers.js";
import IdProvider from "../../../../../providers/IdProvider.js";
import MonthFactory from "../../../../../core/factories/MonthFactory.js";
import Month from "../../../../../core/models/month/Month.js";
import MonthRepository from "../../../../../providers/persistence/repositories/MonthRepository.js";
import {
  insertArchivedMonth,
  insertUnarchivedMonth,
} from "../../../../utils/persistence/seeds/MonthSeeds.js";
import WeeklyExpenseFactory from "../../../../../core/factories/WeeklyExpenseFactory.js";
import { WeeklyExpenseDao } from "../../../../../providers/persistence/entities/WeeklyExpense.js";
import { WeeklyBudgetDao } from "../../../../../providers/persistence/entities/WeeklyBudget.js";
import AccountOutflowFactory from "../../../../../core/factories/AccountOutflowFactory.js";
import AccountBudgetFactory from "../../../../../core/factories/AccountBudgetFactory.js";
import { OutflowDao } from "../../../../../providers/persistence/entities/Outflow.js";
import { AccountDao } from "../../../../../providers/persistence/entities/Account.js";
import { MonthDao } from "../../../../../providers/persistence/entities/Month.js";
import AccountOutflow from "../../../../../core/models/month/account/AccountOutflow.js";
import WeeklyExpense from "../../../../../core/models/month/account/WeeklyExpense.js";
import TransferableMonth from "../../../../../core/models/transferable-month/TransferableMonth.js";

describe("Integration | Providers | Persistence | Repositories | MonthRepository", function () {
  afterEach(async () => {
    await clearDB();
  });

  describe("#save", function () {
    it("should return persisted month instance", async function () {
      // given
      const idProvider = new IdProvider();
      const monthFactory = new MonthFactory(idProvider);
      const repository = new MonthRepository();
      const newMonth = monthFactory.create({
        date: new Date(),
        initialBalance: 2000,
        outflows: [
          {
            label: "outlfow",
            amount: 10.05,
          },
        ],
        weeklyBudgets: [
          {
            name: "Semaine 1",
            initialBalance: 200,
          },
          {
            name: "Semaine 2",
            initialBalance: 200,
          },
          {
            name: "Semaine 3",
            initialBalance: 200,
          },
          {
            name: "Semaine 4",
            initialBalance: 200,
          },
          {
            name: "Semaine 5",
            initialBalance: 200,
          },
        ],
      });

      // when
      const persistedMonth = await repository.save(newMonth);

      // then
      expect(persistedMonth).to.be.instanceof(Month);
      expect(persistedMonth.id).to.be.equal(newMonth.id);
      expect(persistedMonth.account.outflows).to.have.lengthOf(1);
      expect(persistedMonth.account.weeklyBudgets).to.have.lengthOf(5);
    });
    it("should persist which outflows and budgets come from yearly outflows", async function () {
      // given
      const monthFactory = new MonthFactory(new IdProvider());
      const repository = new MonthRepository();
      const newMonth = monthFactory.create({
        date: new Date(),
        initialBalance: 2000,
        outflows: [
          { label: "base", amount: 10 },
          { label: "yearly", amount: 20, isYearly: true },
        ],
        weeklyBudgets: [
          { name: "base", initialBalance: 200 },
          { name: "yearly", initialBalance: 300, isYearly: true },
        ],
      });

      // when
      await repository.save(newMonth);

      // then
      const persistedMonth = await repository.getById(newMonth.id);
      const yearlyOutflowLabels = persistedMonth!.account.outflows
        .filter((o) => o.isYearly)
        .map((o) => o.label);
      const yearlyBudgetNames = persistedMonth!.account.weeklyBudgets
        .filter((b) => b.isYearly)
        .map((b) => b.name);
      expect(yearlyOutflowLabels).to.deep.equal(["yearly"]);
      expect(yearlyBudgetNames).to.deep.equal(["yearly"]);
    });
  });

  describe("#existsForCalendarMonth", function () {
    async function saveMonthDatedAt(isoDate: string) {
      const factory = new MonthFactory(new IdProvider());
      const month = factory.create({
        date: new Date(isoDate),
        initialBalance: 2000,
        outflows: [],
        weeklyBudgets: [],
      });
      await new MonthRepository().save(month);
    }

    it("month-new-02 should find a month stored on the first day at midnight UTC", async function () {
      // given
      await saveMonthDatedAt("2026-12-01T00:00:00.000Z");

      // when / then
      expect(
        await new MonthRepository().existsForCalendarMonth(
          new Date("2026-12-01T00:00:00.000Z")
        )
      ).to.be.true;
    });

    it("month-new-02 should find a month stored on the first day at midnight in Paris", async function () {
      // given
      await saveMonthDatedAt("2026-11-30T23:00:00.000Z");

      // when / then
      expect(
        await new MonthRepository().existsForCalendarMonth(
          new Date("2026-12-01T00:00:00.000Z")
        )
      ).to.be.true;
    });

    it("month-new-02 should not find another calendar month", async function () {
      // given
      await saveMonthDatedAt("2026-12-01T00:00:00.000Z");

      // when / then
      const repository = new MonthRepository();
      expect(
        await repository.existsForCalendarMonth(
          new Date("2027-01-01T00:00:00.000Z")
        )
      ).to.be.false;
      expect(
        await repository.existsForCalendarMonth(
          new Date("2026-11-01T00:00:00.000Z")
        )
      ).to.be.false;
    });
  });

  describe("#findAllUnarchived", function () {
    it("should return all unarchived months", async function () {
      // given
      const persistedUnarchivedMonth = await insertUnarchivedMonth();
      await insertArchivedMonth();

      const repository = new MonthRepository();

      // when
      const foundUnarchivedMonths = await repository.findAllUnarchived();

      // then
      expect(foundUnarchivedMonths).to.have.length(1);
      expect(foundUnarchivedMonths[0].id).to.be.equal(
        persistedUnarchivedMonth.id
      );
      expect(foundUnarchivedMonths[0]).to.be.instanceof(Month);
    });
  });

  describe("#getById", function () {
    it("should return the right month by its id", async function () {
      // given
      const { id } = await insertUnarchivedMonth();

      const repository = new MonthRepository();

      // when
      const foundMonth = await repository.getById(id);

      // then
      expect(foundMonth).to.be.instanceof(Month);
      expect(foundMonth?.id).to.be.equal(id);
    });
    it("checked-order-01 checked-order-02 should give back the check date of outflows and expenses", async function () {
      // given
      const month = (await insertUnarchivedMonth()).toDomain();
      const repository = new MonthRepository();
      const outflowCheckedAt = new Date("2026-12-10T08:30:00.000Z");
      const expenseCheckedAt = new Date("2026-12-11T19:45:00.000Z");
      const weeklyId = month.account.weeklyBudgets[0].id;
      month.addOutflow(
        new AccountOutflow({
          id: "d3c1c0c1-6a51-4a2f-9f4e-2c9b8f0a1001",
          label: "Loyer",
          amount: 800,
          isChecked: true,
          checkedAt: outflowCheckedAt,
        })
      );
      month.addExpenseToWeeklyBudget(
        weeklyId,
        new WeeklyExpense({
          id: "d3c1c0c1-6a51-4a2f-9f4e-2c9b8f0a1002",
          label: "JOW",
          amount: 42,
          date: new Date("2026-12-11T19:00:00.000Z"),
          isChecked: true,
          checkedAt: expenseCheckedAt,
        })
      );
      await repository.save(month);

      // when
      const foundMonth = await repository.getById(month.id);

      // then
      expect(
        foundMonth?.findOutflow("d3c1c0c1-6a51-4a2f-9f4e-2c9b8f0a1001").checkedAt
      ).to.deep.equal(outflowCheckedAt);
      const foundExpense = foundMonth?.account.weeklyBudgets
        .find((weekly) => weekly.id === weeklyId)
        ?.expenses.find((expense) => expense.id === "d3c1c0c1-6a51-4a2f-9f4e-2c9b8f0a1002");
      expect(foundExpense?.checkedAt).to.deep.equal(expenseCheckedAt);
    });
    it("should return null if month does not exist", async function () {
      // given
      const repository = new MonthRepository();
      const unknownMonthId = "abcc0550-2ef7-4841-beec-ef34e59669c2";

      // when
      const foundMonth = await repository.getById(unknownMonthId);

      // then
      expect(foundMonth).to.be.null;
    });
  });

  describe("#addExpenseToWeeklyBudget", () => {
    it("should persist the new expense", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const idProvider = new IdProvider();
      const expenseFactory = new WeeklyExpenseFactory(idProvider);
      const repository = new MonthRepository();
      const weeklyId = month.account.weeklyBudgets[0].id;
      const newExpense = expenseFactory.create({
        amount: 10,
        label: "JOW",
      }, new Date());

      // when
      await repository.addExpenseToWeeklyBudget(month, weeklyId, newExpense);

      // then
      const persistedExpense = await WeeklyExpenseDao.findOneByOrFail({
        id: newExpense.id,
      });
      expect(persistedExpense).not.to.be.null;
      const persistedWeeklyBudget = await WeeklyBudgetDao.findOneByOrFail({
        id: weeklyId,
      });
      const foundExpenseIntoWeeklyBudget = persistedWeeklyBudget.expenses.find(
        (expense) => expense.id === persistedExpense.id
      );
      expect(foundExpenseIntoWeeklyBudget).not.to.be.null;
    });

    it("atomic-02 should not keep the expense when the budget balance can not be written", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const weekly = month.account.weeklyBudgets[0];
      const newExpense = new WeeklyExpenseFactory(new IdProvider()).create({
        amount: 10,
        label: "JOW",
      }, new Date());
      // solde illisible pour Postgres : la seconde écriture échoue
      (weekly as any).currentBalance = "not-a-number";

      // when
      await expect(
        new MonthRepository().addExpenseToWeeklyBudget(month, weekly.id, newExpense)
      ).to.be.rejected;

      // then
      expect(await WeeklyExpenseDao.findOneBy({ id: newExpense.id })).to.be.null;
    });
  });

  describe("#addOutflow", () => {
    it("should add outflow", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const idProvider = new IdProvider();
      const outflowFactory = new AccountOutflowFactory(idProvider);
      const newOutflow = outflowFactory.create({
        amount: 10,
        label: "JOW",
      });

      // when
      await repository.addOutflow(month, newOutflow);

      // then
      const persistedOutflow = await OutflowDao.findOneByOrFail({
        id: newOutflow.id,
      });
      expect(persistedOutflow).not.to.be.null;
      const persistedAccount = await AccountDao.findOneByOrFail({
        id: month.account.id,
      });
      const foundOutflowIntoAccount = persistedAccount.outflows.find(
        (outflow) => outflow.id === persistedOutflow.id
      );
      expect(foundOutflowIntoAccount).not.to.be.null;
    });
  });

  describe("#addBudget", () => {
    it("should add budget", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const idProvider = new IdProvider();
      const budgetFactory = new AccountBudgetFactory(idProvider);
      const newBudget = budgetFactory.create({
        initialBalance: 100,
        name: "Vacances",
      });

      // when
      await repository.addBudget(month, newBudget);

      // then
      const persistedBudget = await WeeklyBudgetDao.findOneByOrFail({
        id: newBudget.id,
      });
      expect(persistedBudget).not.to.be.null;
      const persistedAccount = await AccountDao.findOneByOrFail({
        id: month.account.id,
      });
      const foundBudgetIntoAccount = persistedAccount.weeklyBudgets.find(
        (budget) => budget.id === persistedBudget.id
      );
      expect(foundBudgetIntoAccount).not.to.be.null;
    });
  });

  describe("#updateAccountBalanceAdjustment", () => {
    it("balance-db-01 should persist the adjustment so that the reloaded month gives the corrected balance", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      month.correctAccountCurrentBalance(9999);

      // when
      await repository.updateAccountBalanceAdjustment(month);

      // then
      const reloaded = await repository.getById(month.id);
      expect(reloaded?.account.currentBalance).to.be.equal(9999);
      expect(reloaded?.account.balanceAdjustment).to.be.equal(
        month.account.balanceAdjustment
      );
    });
  });

  describe("#deleteExpense", () => {
    it("should delete the expense", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const idProvider = new IdProvider();
      const expenseFactory = new WeeklyExpenseFactory(idProvider);
      const weeklyId = month.account.weeklyBudgets[0].id;
      const expense = expenseFactory.create({
        amount: 10,
        label: "JOW",
      }, new Date());
      month.addExpenseToWeeklyBudget(weeklyId, expense);
      await repository.save(month);

      // when
      month.deleteExpenseFromWeeklyBudget(weeklyId, expense.id);
      await repository.deleteExpense(month, weeklyId, expense.id);

      // then
      const persistedExpense = await WeeklyExpenseDao.findOneBy({
        id: expense.id,
      });
      expect(persistedExpense).to.be.null;
      const persistedWeeklyBudget = await WeeklyBudgetDao.findOneByOrFail({
        id: weeklyId,
      });
      expect(persistedExpense).not.to.be.oneOf(persistedWeeklyBudget.expenses);
      expect(Number(persistedWeeklyBudget.currentBalance)).to.equal(
        month.account.weeklyBudgets[0].currentBalance
      );
    });

    it("atomic-03 should keep the expense when the budget balance can not be written", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const weekly = month.account.weeklyBudgets[0];
      const expense = new WeeklyExpenseFactory(new IdProvider()).create({
        amount: 10,
        label: "JOW",
      }, new Date());
      month.addExpenseToWeeklyBudget(weekly.id, expense);
      await repository.save(month);
      month.deleteExpenseFromWeeklyBudget(weekly.id, expense.id);
      // solde illisible pour Postgres : la seconde écriture échoue
      (weekly as any).currentBalance = "not-a-number";

      // when
      await expect(
        repository.deleteExpense(month, weekly.id, expense.id)
      ).to.be.rejected;

      // then
      expect(await WeeklyExpenseDao.findOneBy({ id: expense.id })).not.to.be.null;
    });
  });

  describe("#deleteOutflow", () => {
    it("should delete the outflow", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const idProvider = new IdProvider();
      const outflowFactory = new AccountOutflowFactory(idProvider);
      const outflow = outflowFactory.create({
        amount: 10,
        label: "JOW",
      });
      month.addOutflow(outflow);
      await repository.save(month);

      // when
      await repository.deleteOutflow(outflow.id);

      // then
      const persistedOutflow = await OutflowDao.findOneBy({ id: outflow.id });
      expect(persistedOutflow).to.be.null;
      const persistedAccount = await AccountDao.findOneByOrFail({
        id: month.account.id,
      });
      expect(persistedOutflow).not.to.be.oneOf(persistedAccount.outflows);
    });
  });

  describe("#updateBudget", () => {
    it("should update the budget", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const idProvider = new IdProvider();
      const factory = new AccountBudgetFactory(idProvider);
      const budget = factory.create({
        initialBalance: 100,
        name: "Vacanss",
      });
      month.addBudget(budget);
      await repository.save(month);

      // when
      await repository.updateBudget(budget.id, "Vacances");

      // then
      const persistedBudget = await WeeklyBudgetDao.findOneByOrFail({
        id: budget.id,
      });
      expect(persistedBudget.name).to.be.equal("Vacances");
    });
  });

  describe("#manageOutflowsChecking", () => {
    it("should check and uncheck outflows", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const idProvider = new IdProvider();
      const outflowFactory = new AccountOutflowFactory(idProvider);
      const outflowToCheck = outflowFactory.create({
        amount: 10,
        label: "JOW",
      });
      outflowToCheck.uncheck();
      const outflowToUncheck = outflowFactory.create({
        amount: 10,
        label: "JOW",
      });
      outflowToUncheck.check(new Date());
      month.addOutflow(outflowToCheck);
      month.addOutflow(outflowToUncheck);
      await repository.save(month);
      outflowToCheck.check(new Date());
      outflowToUncheck.uncheck();

      // when
      await repository.manageOutflowsChecking([outflowToCheck, outflowToUncheck]);

      // then
      const persistedOutflowToCheck = await OutflowDao.findOneByOrFail({
        id: outflowToCheck.id,
      });
      expect(persistedOutflowToCheck.isChecked).to.be.true;
      const persistedOutflowToUncheck = await OutflowDao.findOneByOrFail({
        id: outflowToUncheck.id,
      });
      expect(persistedOutflowToUncheck.isChecked).to.be.false;
    });
  });

  describe("#manageOutflowsChecking (check date)", () => {
    it("checked-order-01 should store the check date of checked outflows and clear it for unchecked ones", async () => {
      // given
      const month = (await insertUnarchivedMonth()).toDomain();
      const repository = new MonthRepository();
      const outflowFactory = new AccountOutflowFactory(new IdProvider());
      const outflowToCheck = outflowFactory.create({ amount: 10, label: "JOW" });
      const outflowToUncheck = outflowFactory.create({ amount: 20, label: "Box" });
      outflowToUncheck.check(new Date("2026-12-01T08:00:00.000Z"));
      month.addOutflow(outflowToCheck);
      month.addOutflow(outflowToUncheck);
      await repository.save(month);
      const checkedAt = new Date("2026-12-13T10:00:00.000Z");
      outflowToCheck.check(checkedAt);
      outflowToUncheck.uncheck();

      // when
      await repository.manageOutflowsChecking([outflowToCheck, outflowToUncheck]);

      // then
      const persistedOutflowToCheck = await OutflowDao.findOneByOrFail({
        id: outflowToCheck.id,
      });
      expect(persistedOutflowToCheck.checkedAt).to.deep.equal(checkedAt);
      const persistedOutflowToUncheck = await OutflowDao.findOneByOrFail({
        id: outflowToUncheck.id,
      });
      expect(persistedOutflowToUncheck.checkedAt).to.be.null;
    });
  });

  describe("#manageExpensesChecking", () => {
    it("should check and uncheck expenses", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const idProvider = new IdProvider();
      const expenseFactory = new WeeklyExpenseFactory(idProvider);
      const firstWeeklyId = month.account.weeklyBudgets[0].id;
      const expenseToCheck = expenseFactory.create({
        amount: 10,
        label: "JOW",
      }, new Date());
      expenseToCheck.uncheck();
      const secondWeeklyId = month.account.weeklyBudgets[1].id;
      const expenseToUncheck = expenseFactory.create({
        amount: 10,
        label: "JOW",
      }, new Date());
      expenseToUncheck.check(new Date());
      month.addExpenseToWeeklyBudget(firstWeeklyId, expenseToCheck);
      month.addExpenseToWeeklyBudget(secondWeeklyId, expenseToUncheck);
      await repository.save(month);

      // when
      await repository.manageExpensesChecking(month, [
        {
          id: firstWeeklyId,
          expenses: [
            {
              id: expenseToCheck.id,
              isChecked: true,
            },
          ],
        },
        {
          id: secondWeeklyId,
          expenses: [
            {
              id: expenseToUncheck.id,
              isChecked: false,
            },
          ],
        },
      ]);

      // then
      const persistedExpenseToCheck = await WeeklyExpenseDao.findOneByOrFail({
        id: expenseToCheck.id,
      });
      expect(persistedExpenseToCheck.isChecked).to.be.true;
      const persistedExpenseToUncheck = await WeeklyExpenseDao.findOneByOrFail({
        id: expenseToUncheck.id,
      });
      expect(persistedExpenseToUncheck.isChecked).to.be.false;
    });
  });

  describe("#manageExpensesChecking (check date)", () => {
    it("checked-order-02 should store the check date of checked expenses and clear it for unchecked ones", async () => {
      // given
      const month = (await insertUnarchivedMonth()).toDomain();
      const repository = new MonthRepository();
      const expenseFactory = new WeeklyExpenseFactory(new IdProvider());
      const weeklyId = month.account.weeklyBudgets[0].id;
      const expenseToCheck = expenseFactory.create({ amount: 10, label: "JOW" }, new Date());
      const expenseToUncheck = expenseFactory.create({ amount: 20, label: "Resto" }, new Date());
      expenseToUncheck.check(new Date("2026-12-01T08:00:00.000Z"));
      month.addExpenseToWeeklyBudget(weeklyId, expenseToCheck);
      month.addExpenseToWeeklyBudget(weeklyId, expenseToUncheck);
      await repository.save(month);
      const checkedAt = new Date("2026-12-13T10:00:00.000Z");
      month.checkExpense(weeklyId, expenseToCheck.id, checkedAt);
      month.uncheckExpense(weeklyId, expenseToUncheck.id);

      // when
      await repository.manageExpensesChecking(month, [
        {
          id: weeklyId,
          expenses: [
            { id: expenseToCheck.id, isChecked: true },
            { id: expenseToUncheck.id, isChecked: false },
          ],
        },
      ]);

      // then
      const persistedExpenseToCheck = await WeeklyExpenseDao.findOneByOrFail({
        id: expenseToCheck.id,
      });
      expect(persistedExpenseToCheck.checkedAt).to.deep.equal(checkedAt);
      const persistedExpenseToUncheck = await WeeklyExpenseDao.findOneByOrFail({
        id: expenseToUncheck.id,
      });
      expect(persistedExpenseToUncheck.checkedAt).to.be.null;
    });
  });

  describe("#archive", () => {
    it("should archive the month", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      month.archive();

      // when
      await repository.archive(month);

      // then
      const persistedMonth = await MonthDao.findOneByOrFail({ id: month.id });
      expect(persistedMonth.isArchived).to.be.true;
    });
  });

  describe("#updateWeeklyBudgetCurrentBalance", () => {
    it("should update the current balance of the given weekly budget", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const [weekly] = month.account.weeklyBudgets;
      weekly.currentBalance = 9999;

      // when
      await repository.updateWeeklyBudgetCurrentBalance(month, weekly.id);

      // then
      const updatedWeeklyBudget = await WeeklyBudgetDao.findOneByOrFail({
        id: weekly.id,
      });
      expect(updatedWeeklyBudget.currentBalance).to.be.equal("9999");
    });
  });

  describe("#findAllArchived", () => {
    it("should return the list of archived months", async () => {
      // given
      await insertUnarchivedMonth();
      const archivedMonth = await insertArchivedMonth();
      const repository = new MonthRepository();

      // when
      const list = await repository.findAllArchived();

      // then
      expect(list).to.have.length(1);
      expect(list[0].id).to.be.equal(archivedMonth.id);
    });
  });

  describe("#unarchive", () => {
    it("should unarchive the month", async () => {
      // given
      const monthDao = await insertArchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      month.unarchive();

      // when
      await repository.unarchive(month);

      // then
      const persistedMonth = await MonthDao.findOneByOrFail({ id: month.id });
      expect(persistedMonth.isArchived).to.be.false;
    });
  });

  describe("#delete", () => {
    it("should delete the month", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();

      // when
      await repository.delete(month);

      // then
      const persistedMonth = await MonthDao.findOneBy({ id: month.id });
      expect(persistedMonth).to.be.null;
      const persistedAccount = await AccountDao.findOneBy({
        id: month.account.id,
      });
      expect(persistedAccount).to.be.null;
    });

    it("atomic-01 should keep the month when its account can not be deleted", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      // identifiant illisible pour Postgres : la seconde suppression échoue
      month.account.id = "not-a-uuid";

      // when
      await expect(new MonthRepository().delete(month)).to.be.rejected;

      // then
      expect(await MonthDao.findOneBy({ id: month.id })).not.to.be.null;
    });
  });

  describe("#getTransferableById", function () {
    it("should return the right month by its id", async function () {
      // given
      const { id } = await insertUnarchivedMonth();

      const repository = new MonthRepository();

      // when
      const foundMonth = await repository.getTransferableById(id);

      // then
      expect(foundMonth).to.be.instanceof(TransferableMonth);
      expect(foundMonth?.month.id).to.be.equal(id);
    });
    it("should return null if month does not exist", async function () {
      // given
      const repository = new MonthRepository();
      const unknownMonthId = "abcc0550-2ef7-4841-beec-ef34e59669c2";

      // when
      const foundMonth = await repository.getTransferableById(unknownMonthId);

      // then
      expect(foundMonth).to.be.null;
    });
  });

  describe("#updateWeeklyBudgetInitialBalance", () => {
    it("should update the initial balance of the given weekly budget", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const month = monthDao.toDomain();
      const repository = new MonthRepository();
      const [weekly] = month.account.weeklyBudgets;
      weekly.initialBalance = 9999;

      // when
      await repository.updateWeeklyBudgetInitialBalance(month, weekly.id);

      // then
      const updatedWeeklyBudget = await WeeklyBudgetDao.findOneByOrFail({
        id: weekly.id,
      });
      expect(updatedWeeklyBudget.initialBalance).to.be.equal("9999");
    });
  });

  describe("#removeBudget", () => {
    it("balance-db-02 should hide the budget and keep its checked expenses in the current balance", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const repository = new MonthRepository();
      const month = monthDao.toDomain();
      const budget = month.account.weeklyBudgets[0];
      const expense = new WeeklyExpenseFactory(new IdProvider()).create(
        { amount: 10, label: "JOW" },
        new Date()
      );
      month.addExpenseToWeeklyBudget(budget.id, expense);
      month.checkExpense(budget.id, expense.id, new Date());
      await repository.save(month);
      const balanceBeforeRemoval = month.account.currentBalance;

      // when
      await repository.removeBudget(budget.id);

      // then
      const reloaded = await repository.getById(month.id);
      expect(reloaded?.account.weeklyBudgets.map((b) => b.id)).not.to.include(
        budget.id
      );
      expect(
        reloaded?.account.removedWeeklyBudgets.map((b) => b.id)
      ).to.deep.equal([budget.id]);
      expect(reloaded?.account.currentBalance).to.equal(balanceBeforeRemoval);
      const persistedExpense = await WeeklyExpenseDao.findOneBy({
        id: expense.id,
      });
      expect(persistedExpense).not.to.be.null;
    });

    it("balance-db-03 should keep a hidden budget hidden when the month gets saved again", async () => {
      // given
      const monthDao = await insertUnarchivedMonth();
      const repository = new MonthRepository();
      const month = monthDao.toDomain();
      const budgetId = month.account.weeklyBudgets[0].id;
      month.removeBudget(budgetId);
      await repository.removeBudget(budgetId);

      // when
      await repository.save(month);

      // then
      const reloaded = await repository.getById(month.id);
      expect(
        reloaded?.account.removedWeeklyBudgets.map((b) => b.id)
      ).to.deep.equal([budgetId]);
      expect(reloaded?.account.weeklyBudgets.map((b) => b.id)).not.to.include(
        budgetId
      );
    });
  });
});
