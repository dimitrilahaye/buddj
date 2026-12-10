import sinon from "sinon";
import expect from "../../../test-helpers.js";
import AccountBudgetFactory from "../../../../core/factories/AccountBudgetFactory.js";
import WeeklyBudget from "../../../../core/models/month/account/WeeklyBudget.js";
import {
  AccountBudgetInitialBalanceMustBePositiveError,
  AccountBudgetNameCantBeEmptyError,
} from "../../../../core/errors/WeeklyBudgetErrors.js";

describe("Unit | Core | Factories | AccountBudgetFactory", function () {
  describe("#create", function () {
    it("should give a budget with right data", function () {
      // given
      const idProvider = {
        get: sinon.stub<any, string>(),
      };
      idProvider.get.returns("uuid");

      const factory = new AccountBudgetFactory(idProvider);
      const command = {
        name: "Vacances",
        initialBalance: 100,
      };

      // when
      const budget = factory.create(command);

      // then
      expect(budget).to.be.instanceof(WeeklyBudget);
      expect(budget).to.deep.equal({
        id: "uuid",
        ...command,
        currentBalance: 100,
        pendingFrom: null,
        isYearly: false,
        expenses: [],
        startAt: null,
        endAt: null,
      });
    });

    it("add-03 should refuse a name made of spaces", function () {
      // given
      const factory = new AccountBudgetFactory({ get: () => "uuid" });

      // when / then
      expect(() =>
        factory.create({ name: "   ", initialBalance: 100 })
      ).to.throw(AccountBudgetNameCantBeEmptyError);
    });

    for (const initialBalance of [0, -100]) {
      it(`add-04 should refuse the amount ${initialBalance}`, function () {
        // given
        const factory = new AccountBudgetFactory({ get: () => "uuid" });

        // when / then
        expect(() =>
          factory.create({ name: "Vacances", initialBalance })
        ).to.throw(AccountBudgetInitialBalanceMustBePositiveError);
      });
    }
  });
});
