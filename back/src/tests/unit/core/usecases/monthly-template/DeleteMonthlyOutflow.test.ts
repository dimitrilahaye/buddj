import expect from "../../../../test-helpers.js";
import DeleteMonthlyOutflow from "../../../../../core/usecases/monthly-template/DeleteMonthlyOutflow.js";
import {
  MonthlyTemplateDoesNotExistError,
  MonthlyOutflowTemplateNotFoundError,
} from "../../../../../core/errors/MonthlyTemplateErrors.js";
import {
  monthlyBudgetTemplateRepositoryStub,
  monthlyOutflowTemplateRepositoryStub,
  monthlyTemplateRepositoryStub,
  dateProviderStub,
  resetStubs,
} from "../test-helpers.js";
import sinon from "sinon";
import { afterEach, beforeEach } from "mocha";

describe("Unit | Core | Usecases | DeleteMonthlyOutflow", function () {
  const now = new Date("2026-12-13T10:00:00.000Z");

  beforeEach(() => {
    dateProviderStub.getNow.returns(now);
  });

  afterEach(() => {
    resetStubs();
  });

  it("should return updated template", async () => {});

  describe("when the line does not belong to the template", () => {
    it("tpl-del-02 should throw and delete nothing", async () => {
      // given
      const command = { templateId: "template-id", outflowId: "other-template-line" };
      monthlyTemplateRepositoryStub.getById.resolves({
        id: command.templateId,
        removeOutflow: sinon.stub().throws(new MonthlyOutflowTemplateNotFoundError()),
      });
      monthlyOutflowTemplateRepositoryStub.getAllByTemplateId.resolves([]);
      monthlyBudgetTemplateRepositoryStub.getAllByTemplateId.resolves([]);
      const usecase = new DeleteMonthlyOutflow(
        monthlyTemplateRepositoryStub,
        monthlyOutflowTemplateRepositoryStub,
        monthlyBudgetTemplateRepositoryStub,
        dateProviderStub
      );

      // when / then
      await expect(usecase.execute(command)).to.be.rejectedWith(MonthlyOutflowTemplateNotFoundError);
      expect(monthlyOutflowTemplateRepositoryStub.deleteById).to.not.have.been.called;
    });
  });
  describe("when template does not exist", () => {
    it("should throw an error", async () => {
      // given
      const command = { templateId: "unexisting-id", outflowId: "id" };
      monthlyTemplateRepositoryStub.getById.resolves(null);
      const usecase = new DeleteMonthlyOutflow(
        monthlyTemplateRepositoryStub,
        monthlyOutflowTemplateRepositoryStub,
        monthlyBudgetTemplateRepositoryStub,
        dateProviderStub
      );

      // when / then
      await expect(usecase.execute(command)).to.be.rejectedWith(
        MonthlyTemplateDoesNotExistError
      );
      expect(monthlyTemplateRepositoryStub.getById).has.been.calledWith(
        command.templateId
      );
    });

    it("should update the template and return it", async () => {
      // given
      const command = { templateId: "id", outflowId: "id" };
      const templateGetByIdSpy = {
        id: command.templateId,
        removeOutflow: sinon.spy(),
        assignMonth: sinon.stub().returnsThis(),
        outflows: [],
        budgets: [],
      };
      monthlyTemplateRepositoryStub.getById.resolves(templateGetByIdSpy);
      const expectedTemplateOutflows = Symbol("expectedTemplateOutflows");
      monthlyOutflowTemplateRepositoryStub.getAllByTemplateId.resolves(
        expectedTemplateOutflows
      );

      const expectedTemplateBudgets = Symbol("expectedTemplateBudgets");
      monthlyBudgetTemplateRepositoryStub.getAllByTemplateId.resolves(
        expectedTemplateBudgets
      );

      const usecase = new DeleteMonthlyOutflow(
        monthlyTemplateRepositoryStub,
        monthlyOutflowTemplateRepositoryStub,
        monthlyBudgetTemplateRepositoryStub,
        dateProviderStub
      );

      // when
      const monthlyTemplate = await usecase.execute(command);

      // then
      expect(monthlyTemplateRepositoryStub.getById).has.been.calledWith(
        command.templateId
      );

      expect(templateGetByIdSpy.removeOutflow).has.been.calledWith(
        command.outflowId
      );

      expect(
        monthlyOutflowTemplateRepositoryStub.getAllByTemplateId
      ).to.have.been.calledOnceWith(command.templateId);
      expect(
        monthlyBudgetTemplateRepositoryStub.getAllByTemplateId
      ).to.have.been.calledOnceWith(command.templateId);
      expect(
        monthlyOutflowTemplateRepositoryStub.deleteById
      ).to.have.been.calledOnceWith(command.outflowId);

      expect(monthlyTemplate.budgets).to.be.equals(expectedTemplateBudgets);
      expect(monthlyTemplate.outflows).to.be.equals(expectedTemplateOutflows);
      expect(templateGetByIdSpy.assignMonth).to.have.been.calledOnceWithExactly(now);
    });
  });
});
