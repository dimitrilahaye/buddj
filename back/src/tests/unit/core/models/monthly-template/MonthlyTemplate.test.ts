import expect, { Clock } from "../../../../test-helpers.js";
import MonthlyTemplate from "../../../../../core/models/monthly-template/MonthlyTemplate.js";
import MonthlyWeeklyBudgetTemplate from "../../../../../core/models/monthly-template/MonthlyBudgetTemplate.js";
import MonthlyOutflowTemplate from "../../../../../core/models/monthly-template/MonthlyOutflowTemplate.js";
import {
  MonthlyBudgetTemplateNotFoundError,
  MonthlyOutflowTemplateNotFoundError,
  MonthlyTemplateNameCanNotBeEmptyError,
} from "../../../../../core/errors/MonthlyTemplateErrors.js";
import { resetStubs } from "../../usecases/test-helpers.js";
import { after } from "mocha";

after(() => {
  resetStubs();
});

describe("Unit | Core | Models | Template | MonthlyTemplate", function () {
  const monthDate = new Date("2024-01-01");

  describe("#constructor", function () {
    let clock = new Clock();

    afterEach(() => {
      clock.restore();
    });

    it("should give an outflow template with right data", function () {
      // given
      clock.start(monthDate);

      const props = {
        id: "id",
        name: "template",
        isDefault: true,
        budgets: [
          new MonthlyWeeklyBudgetTemplate({
            id: "id",
            name: "Semaine 1",
            initialBalance: 200,
          }),
        ],
        outflows: [
          new MonthlyOutflowTemplate({
            id: "id",
            label: "outflow",
            amount: 10,
          }),
        ],
      };

      // when
      const month = new MonthlyTemplate(props);

      // then
      expect(month).to.deep.equal({
        ...props,
        month: monthDate,
        startingBalance: 0,
      });
    });
  });

  describe("#assignMonth", () => {
    it("should set the reference month of the template", () => {
      // given
      const template = new MonthlyTemplate({ id: "id", name: "template", isDefault: true });
      const month = new Date("2026-12-13T10:00:00.000Z");

      // when
      const returned = template.assignMonth(month);

      // then
      expect(template.month).to.equal(month);
      expect(returned).to.equal(template);
    });
  });

  describe("#updateName", () => {
    const month = new MonthlyTemplate({
      id: "id",
      name: "template",
      isDefault: true,
      budgets: [],
      outflows: [
        new MonthlyOutflowTemplate({
          id: "id",
          label: "outflow",
          amount: 10,
        }),
      ],
    });
    it("should update the template name", () => {
      // given
      const expectedNewName = "New template name";

      // when
      month.updateName(expectedNewName);

      // then
      expect(month.name).to.equal(expectedNewName);
    });
    describe("if new name is empty", () => {
      it("should throw an error", () => {
        // when / then
        expect(() => month.updateName("")).to.throw(
          MonthlyTemplateNameCanNotBeEmptyError
        );
      });
    });
  });

  describe("#updateIsDefault", () => {
    it("should update the template isDefault value", () => {
      // given
      const month = new MonthlyTemplate({
        id: "id",
        name: "template",
        isDefault: true,
        budgets: [],
        outflows: [
          new MonthlyOutflowTemplate({
            id: "id",
            label: "outflow",
            amount: 10,
          }),
        ],
      });
      const expectedNewIsDefault = false;

      // when
      month.updateIsDefault(expectedNewIsDefault);

      // then
      expect(month.isDefault).to.equal(expectedNewIsDefault);
    });
  });

  describe("#removeOutflow", () => {
    it("tpl-del-02 should refuse an outflow that is not in the template", function () {
      // given
      const template = new MonthlyTemplate({
        id: "id",
        name: "template",
        isDefault: true,
        outflows: [
          new MonthlyOutflowTemplate({ id: "mine", label: "outflow", amount: 10 }),
        ],
      });

      // when / then
      expect(() => template.removeOutflow("other-template-outflow")).to.throw(
        MonthlyOutflowTemplateNotFoundError
      );
      expect(template.outflows).to.have.length(1);
    });

    it("tpl-del-01 should delete the outflow", function () {
      // given
      const outflowId = "id";
      const props = {
        id: "id",
        name: "template",
        isDefault: true,
        outflows: [
          new MonthlyOutflowTemplate({
            id: outflowId,
            label: "outflow",
            amount: 10,
          }),
        ],
      };
      const month = new MonthlyTemplate(props);

      // when
      month.removeOutflow(outflowId);

      // then
      expect(month.outflows).to.have.length(0);
    });
  });

  describe("#removeBudget", () => {
    it("tpl-del-04 should refuse a budget that is not in the template", function () {
      // given
      const template = new MonthlyTemplate({
        id: "id",
        name: "template",
        isDefault: true,
        budgets: [
          new MonthlyWeeklyBudgetTemplate({
            id: "mine",
            name: "Semaine 1",
            initialBalance: 200,
          }),
        ],
      });

      // when / then
      expect(() => template.removeBudget("other-template-budget")).to.throw(
        MonthlyBudgetTemplateNotFoundError
      );
      expect(template.budgets).to.have.length(1);
    });

    it("tpl-del-03 should delete the budget", function () {
      // given
      const budgetId = "id";
      const props = {
        id: "id",
        name: "template",
        isDefault: true,
        budgets: [
          new MonthlyWeeklyBudgetTemplate({
            id: budgetId,
            name: "Semaine 1",
            initialBalance: 200,
          }),
        ],
        outflows: [
          new MonthlyOutflowTemplate({
            id: "id",
            label: "outflow",
            amount: 10,
          }),
        ],
      };
      const month = new MonthlyTemplate(props);

      // when
      month.removeBudget(budgetId);

      // then
      expect(month.budgets).to.have.length(0);
    });
  });

  describe("#addOutflow", () => {
    it("should add the outflow", function () {
      // given
      const budgetId = "id";
      const props = {
        id: "id",
        name: "template",
        isDefault: true,
        budgets: [
          new MonthlyWeeklyBudgetTemplate({
            id: budgetId,
            name: "Semaine 1",
            initialBalance: 200,
          }),
        ],
      };
      const month = new MonthlyTemplate(props);

      // when
      month.addOutflow(
        new MonthlyOutflowTemplate({
          id: "id",
          label: "outflow",
          amount: 10,
        })
      );

      // then
      expect(month.outflows).to.have.length(1);
    });
  });

  describe("#addBudget", () => {
    it("should add the budget", function () {
      // given
      const budgetId = "id";
      const props = {
        id: "id",
        name: "template",
        isDefault: true,
      };
      const month = new MonthlyTemplate(props);

      // when
      month.addBudget(
        new MonthlyWeeklyBudgetTemplate({
          id: budgetId,
          name: "Semaine 1",
          initialBalance: 200,
        })
      );

      // then
      expect(month.budgets).to.have.length(1);
    });
  });

  describe("#duplicate", function () {
    it("should copy the lines under new ids into a non default template", function () {
      // given
      const source = new MonthlyTemplate({
        id: "source-id",
        name: "Hiver",
        isDefault: true,
        outflows: [
          new MonthlyOutflowTemplate({ id: "o1", label: "Loyer", amount: 800 }),
        ],
        budgets: [
          new MonthlyWeeklyBudgetTemplate({
            id: "b1",
            name: "Courses",
            initialBalance: 200,
          }),
        ],
      });
      let counter = 0;
      const newId = () => `new-${++counter}`;

      // when
      const copy = source.duplicate({ name: "Hiver (copie)", newId });

      // then
      expect(copy.id).to.equal("new-1");
      expect(copy.name).to.equal("Hiver (copie)");
      expect(copy.isDefault).to.be.false;
      expect(copy.outflows).to.deep.equal([
        new MonthlyOutflowTemplate({ id: "new-2", label: "Loyer", amount: 800 }),
      ]);
      expect(copy.budgets).to.deep.equal([
        new MonthlyWeeklyBudgetTemplate({
          id: "new-3",
          name: "Courses",
          initialBalance: 200,
        }),
      ]);
      expect(source.outflows[0].id).to.equal("o1");
    });
  });
});
