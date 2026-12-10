import expect from "../../../test-helpers.js";
import sinon from "sinon";
import Month from "../../../../core/models/month/Month.js";
import MonthFactory from "../../../../core/factories/MonthFactory.js";
import { AccountInitialBalanceError } from "../../../../core/errors/AccountErrors.js";
import {
  AccountOutflowAmountMustBePositiveError,
  AccountOutflowLabelCanNotBeEmptyError,
} from "../../../../core/errors/AccountOuflowErrors.js";
import {
  AccountBudgetBalanceCanNotBeNegativeError,
  AccountBudgetInitialBalanceMustBePositiveError,
  AccountBudgetNameCantBeEmptyError,
} from "../../../../core/errors/WeeklyBudgetErrors.js";

function monthCommand(overrides: {
  outflows?: { label: string; amount: number }[];
  weeklyBudgets?: { name: string; initialBalance: number; expenses?: any[] }[];
}) {
  return {
    date: new Date(),
    initialBalance: 2000,
    outflows: overrides.outflows ?? [{ label: "Loyer", amount: 800 }],
    weeklyBudgets: overrides.weeklyBudgets ?? [
      { name: "Courses", initialBalance: 200, expenses: [] },
    ],
  };
}

describe("Unit | Core | Factories | MonthFactory", function () {
  describe("#create", function () {
    it("should give a month with right data", function () {
      // given
      const idProvider = {
        get: sinon.stub<any, string>(),
      };
      idProvider.get.returns("uuid");

      const factory = new MonthFactory(idProvider);
      const command = {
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
            expenses: [],
          },
        ],
      };

      // when
      const month = factory.create(command);

      // then
      expect(month).to.be.instanceof(Month);
      expect(month.account.outflows).to.have.lengthOf(1);
      expect(month.account.weeklyBudgets).to.have.lengthOf(1);
    });
    it("should keep which outflows and budgets come from yearly outflows", function () {
      // given
      const idProvider = {
        get: sinon.stub<any, string>(),
      };
      idProvider.get.returns("uuid");

      const factory = new MonthFactory(idProvider);
      const command = {
        date: new Date(),
        initialBalance: 2000,
        outflows: [
          { label: "base", amount: 10 },
          { label: "yearly", amount: 20, isYearly: true },
        ],
        weeklyBudgets: [
          { name: "base", initialBalance: 200, expenses: [] },
          { name: "yearly", initialBalance: 300, expenses: [], isYearly: true },
        ],
      };

      // when
      const month = factory.create(command);

      // then
      expect(month.account.outflows.map((o) => o.isYearly)).to.deep.equal([
        false,
        true,
      ]);
      expect(month.account.weeklyBudgets.map((b) => b.isYearly)).to.deep.equal(
        [false, true]
      );
    });
    it("should throw an error if current balance is negative", function () {
      // given
      const idProvider = {
        get: sinon.stub<any, string>(),
      };
      idProvider.get.returns("uuid");

      const factory = new MonthFactory(idProvider);
      const command = {
        date: new Date(),
        initialBalance: -2000,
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
            expenses: [],
          },
        ],
      };

      // when / then
      expect(() => factory.create(command)).to.throw(
        AccountInitialBalanceError
      );
    });
    it("should throw an error if current balance is 0", function () {
      // given
      const idProvider = {
        get: sinon.stub<any, string>(),
      };
      idProvider.get.returns("uuid");

      const factory = new MonthFactory(idProvider);
      const command = {
        date: new Date(),
        initialBalance: 0,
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
            expenses: [],
          },
        ],
      };

      // when / then
      expect(() => factory.create(command)).to.throw(
        AccountInitialBalanceError
      );
    });

    it("month-new-01 should refuse an outflow with an empty label", function () {
      // given
      const factory = new MonthFactory({ get: () => "uuid" });
      const command = monthCommand({ outflows: [{ label: "  ", amount: 10 }] });

      // when / then
      expect(() => factory.create(command)).to.throw(
        AccountOutflowLabelCanNotBeEmptyError
      );
    });

    it("month-new-01 should refuse an outflow with an amount not above 0", function () {
      // given
      const factory = new MonthFactory({ get: () => "uuid" });
      const command = monthCommand({ outflows: [{ label: "Loyer", amount: -1 }] });

      // when / then
      expect(() => factory.create(command)).to.throw(
        AccountOutflowAmountMustBePositiveError
      );
    });

    it("month-new-01 should refuse a budget with a name made of spaces", function () {
      // given
      const factory = new MonthFactory({ get: () => "uuid" });
      const command = monthCommand({
        weeklyBudgets: [{ name: "  ", initialBalance: 200, expenses: [] }],
      });

      // when / then
      expect(() => factory.create(command)).to.throw(
        AccountBudgetNameCantBeEmptyError
      );
    });

    it("month-new-01 should refuse a budget with an amount not above 0", function () {
      // given
      const factory = new MonthFactory({ get: () => "uuid" });
      const command = monthCommand({
        weeklyBudgets: [{ name: "Courses", initialBalance: 0, expenses: [] }],
      });

      // when / then
      expect(() => factory.create(command)).to.throw(
        AccountBudgetInitialBalanceMustBePositiveError
      );
    });

    it("month-new-01 should refuse a budget whose expenses exceed its amount", function () {
      // given
      const factory = new MonthFactory({ get: () => "uuid" });
      const command = monthCommand({
        weeklyBudgets: [
          {
            name: "Courses",
            initialBalance: 30,
            expenses: [{ label: "Marché", amount: 45, date: new Date() }],
          },
        ],
      });

      // when / then
      expect(() => factory.create(command)).to.throw(
        AccountBudgetBalanceCanNotBeNegativeError
      );
    });
  });
});
