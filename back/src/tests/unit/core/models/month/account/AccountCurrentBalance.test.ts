import expect from "../../../../../test-helpers.js";
import Account from "../../../../../../core/models/month/account/Account.js";
import AccountOutflow from "../../../../../../core/models/month/account/AccountOutflow.js";
import WeeklyBudget from "../../../../../../core/models/month/account/WeeklyBudget.js";
import WeeklyExpense from "../../../../../../core/models/month/account/WeeklyExpense.js";
import { WeeklyBudgetNotFoundError } from "../../../../../../core/errors/WeeklyBudgetErrors.js";

const checkedAt = new Date("2026-12-13T10:00:00.000Z");

function outflow(id: string, amount: number, isChecked = false) {
  return new AccountOutflow({ id, label: id, amount, isChecked });
}

function expense(id: string, amount: number, isChecked = false) {
  return new WeeklyExpense({
    id,
    label: id,
    amount,
    date: new Date("2026-12-01T00:00:00.000Z"),
    isChecked,
  });
}

function budget(id: string, initialBalance: number, expenses: WeeklyExpense[] = []) {
  return new WeeklyBudget({ id, name: id, initialBalance, expenses });
}

function account(props: {
  startingBalance?: number;
  balanceAdjustment?: number;
  outflows?: AccountOutflow[];
  weeklyBudgets?: WeeklyBudget[];
  removedWeeklyBudgets?: WeeklyBudget[];
}) {
  return new Account({
    id: "account-id",
    startingBalance: props.startingBalance ?? 2000,
    balanceAdjustment: props.balanceAdjustment,
    outflows: props.outflows ?? [],
    weeklyBudgets: props.weeklyBudgets ?? [],
    removedWeeklyBudgets: props.removedWeeklyBudgets,
  });
}

describe("Unit | Core | Models | Month | Account | current balance", function () {
  it("balance-01 should start at the starting balance", function () {
    expect(account({ startingBalance: 2000 }).currentBalance).to.equal(2000);
  });

  it("balance-02 should take the amounts of checked outflows and checked expenses off the starting balance, and add the adjustment", function () {
    const acc = account({
      startingBalance: 2000,
      balanceAdjustment: 300,
      outflows: [outflow("loyer", 800, true), outflow("edf", 60)],
      weeklyBudgets: [
        budget("s1", 200, [expense("courses", 50, true), expense("resto", 30)]),
      ],
      removedWeeklyBudgets: [budget("s0", 100, [expense("pain", 20, true)])],
    });

    expect(acc.currentBalance).to.equal(2000 + 300 - 800 - 50 - 20);
  });

  it("balance-03 should go down when an outflow gets checked and back up when it gets unchecked", function () {
    const acc = account({ outflows: [outflow("loyer", 800)] });

    acc.checkOutflow("loyer", checkedAt);
    expect(acc.currentBalance).to.equal(1200);

    acc.uncheckOutflow("loyer");
    expect(acc.currentBalance).to.equal(2000);
  });

  it("balance-04 should go down when an expense gets checked and back up when it gets unchecked", function () {
    const acc = account({ weeklyBudgets: [budget("s1", 200, [expense("courses", 50)])] });

    acc.checkExpense("s1", "courses", checkedAt);
    expect(acc.currentBalance).to.equal(1950);

    acc.uncheckExpense("s1", "courses");
    expect(acc.currentBalance).to.equal(2000);
  });

  it("balance-05 should follow the new amount of a checked outflow", function () {
    const acc = account({ outflows: [outflow("loyer", 800, true)] });

    acc.updateOutflow("loyer", "loyer", 850);

    expect(acc.currentBalance).to.equal(1150);
  });

  it("balance-06 should follow the new amount of a checked expense", function () {
    const acc = account({ weeklyBudgets: [budget("s1", 200, [expense("courses", 50, true)])] });

    acc.updateExpenseAmountFromWeeklyBudget("s1", "courses", 70);

    expect(acc.currentBalance).to.equal(1930);
  });

  it("balance-07 should give back the amount of a checked outflow that gets deleted", function () {
    const acc = account({ outflows: [outflow("loyer", 800, true)] });

    acc.deleteOutflow("loyer");

    expect(acc.currentBalance).to.equal(2000);
  });

  it("balance-08 should give back the amount of a checked expense that gets deleted", function () {
    const acc = account({ weeklyBudgets: [budget("s1", 200, [expense("courses", 50, true)])] });

    acc.deleteExpenseFromWeeklyBudget("s1", "courses");

    expect(acc.currentBalance).to.equal(2000);
  });

  it("balance-09 should not move when unchecked outflows, budgets or unchecked expenses get added", function () {
    const acc = account({ weeklyBudgets: [budget("s1", 200)] });

    acc.addOutflow(outflow("edf", 60));
    acc.addBudget(budget("s2", 150));
    acc.addExpenseToWeeklyBudget("s1", expense("courses", 50));

    expect(acc.currentBalance).to.equal(2000);
  });

  it("balance-10 should not move when a checked expense moves to another budget", function () {
    const acc = account({
      weeklyBudgets: [budget("s1", 200, [expense("courses", 50, true)]), budget("s2", 200)],
    });

    acc.updateExpenseWeeklyBudget("s1", "s2", "courses");

    expect(acc.currentBalance).to.equal(1950);
  });

  describe("removed budgets", function () {
    it("balance-11 should keep the checked expenses of a removed budget in the current balance", function () {
      const acc = account({ weeklyBudgets: [budget("s1", 200, [expense("courses", 200, true)])] });

      acc.removeBudget("s1");

      expect(acc.currentBalance).to.equal(1800);
    });

    it("balance-12 should hide a removed budget from the budgets of the account", function () {
      const acc = account({ weeklyBudgets: [budget("s1", 200), budget("s2", 200)] });

      acc.removeBudget("s1");

      expect(acc.weeklyBudgets.map((b) => b.id)).to.deep.equal(["s2"]);
      expect(acc.removedWeeklyBudgets.map((b) => b.id)).to.deep.equal(["s1"]);
    });

    it("balance-13 should not let an expense be added to a removed budget", function () {
      const acc = account({ weeklyBudgets: [budget("s1", 200)] });

      acc.removeBudget("s1");

      expect(() => acc.addExpenseToWeeklyBudget("s1", expense("courses", 50))).to.throw(
        WeeklyBudgetNotFoundError
      );
    });
  });

  describe("manual correction", function () {
    it("balance-14 should give the typed balance and record the gap as an adjustment", function () {
      const acc = account({ outflows: [outflow("loyer", 800, true)] });

      acc.correctCurrentBalance(1500);

      expect(acc.currentBalance).to.equal(1500);
      expect(acc.balanceAdjustment).to.equal(300);
    });

    it("balance-15 should keep following the checks after a correction", function () {
      const acc = account({
        outflows: [outflow("loyer", 800, true)],
        weeklyBudgets: [budget("s1", 200, [expense("courses", 50)])],
      });

      acc.correctCurrentBalance(1500);
      acc.checkExpense("s1", "courses", checkedAt);

      expect(acc.currentBalance).to.equal(1450);
    });

    it("balance-16 should replace a previous correction when the balance gets typed again", function () {
      const acc = account({ outflows: [outflow("loyer", 800, true)] });

      acc.correctCurrentBalance(2200);
      acc.correctCurrentBalance(1300);

      expect(acc.currentBalance).to.equal(1300);
      expect(acc.balanceAdjustment).to.equal(100);
    });

    it("balance-17 should accept a correction downwards", function () {
      const acc = account({ startingBalance: 2000 });

      acc.correctCurrentBalance(1990.5);

      expect(acc.currentBalance).to.equal(1990.5);
      expect(acc.balanceAdjustment).to.equal(-9.5);
    });
  });

  it("balance-18 should round the current balance to the cent", function () {
    const acc = account({
      startingBalance: 1000,
      outflows: [outflow("a", 0.1, true), outflow("b", 0.2, true)],
    });

    expect(acc.currentBalance).to.equal(999.7);
  });
});
