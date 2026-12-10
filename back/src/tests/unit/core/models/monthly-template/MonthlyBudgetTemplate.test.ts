import expect from "../../../../test-helpers.js";
import MonthlyBudgetTemplate from "../../../../../core/models/monthly-template/MonthlyBudgetTemplate.js";
import {
  MonthlyBudgetTemplateInitialBalanceMustBePositiveError,
  MonthlyBudgetTemplateNameCanNotBeEmptyError,
} from "../../../../../core/errors/MonthlyTemplateErrors.js";

describe("Unit | Core | Models | Template | MonthlyBudgetTemplate", function () {
  describe("#constructor", function () {
    it("should give a weekly budget template with right data", function () {
      // given
      const props = {
        id: "id",
        name: "Semaine 1",
        initialBalance: 200,
      };

      // when
      const budget = new MonthlyBudgetTemplate(props);

      // then
      expect(budget).to.deep.equal(props);
    });

    it("min-01 should accept an initial balance under one euro", function () {
      const budget = new MonthlyBudgetTemplate({
        id: "id",
        name: "Café",
        initialBalance: 0.5,
      });
      expect(budget.initialBalance).to.equal(0.5);
    });

    it("should throw an error if initial balance is not positive", function () {
      // given
      const props = {
        id: "id",
        name: "Semaine 1",
        initialBalance: 0,
      };

      // when / then
      expect(() => new MonthlyBudgetTemplate(props)).to.throw(
        MonthlyBudgetTemplateInitialBalanceMustBePositiveError
      );
    });

    it("should throw an error if name is empty", function () {
      // given
      const props = {
        id: "id",
        name: "",
        initialBalance: 200,
      };

      // when / then
      expect(() => new MonthlyBudgetTemplate(props)).to.throw(
        MonthlyBudgetTemplateNameCanNotBeEmptyError
      );
    });
  });
});
