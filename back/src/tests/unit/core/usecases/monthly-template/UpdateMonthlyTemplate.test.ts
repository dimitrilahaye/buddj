import expect from "../../../../test-helpers.js";
import UpdateMonthlyTemplate from "../../../../../core/usecases/monthly-template/UpdateMonthlyTemplate.js";
import {
  MonthlyTemplateDoesNotExistError,
  MonthlyTemplateNameAlreadyUsedError,
} from "../../../../../core/errors/MonthlyTemplateErrors.js";
import {
  monthlyBudgetTemplateRepositoryStub,
  monthlyOutflowTemplateRepositoryStub,
  monthlyTemplateRepositoryStub,
  dateProviderStub,
  resetStubs,
} from "../test-helpers.js";
import sinon from "sinon";
import { afterEach } from "mocha";
import MonthlyTemplate from "../../../../../core/models/monthly-template/MonthlyTemplate.js";

describe("Unit | Core | Usecases | UpdateMonthlyTemplate", function () {
  afterEach(() => {
    resetStubs();
  });

  it("should return updated template", async () => {});
  describe("when template does not exist", () => {
    it("should throw an error", async () => {
      // given
      const command = { id: "unexisting-id", name: "newName", isDefault: true };
      monthlyTemplateRepositoryStub.getById.resolves(null);
      const usecase = new UpdateMonthlyTemplate(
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
        command.id
      );
    });

    it("should update the template and return it", async () => {
      // given
      const command = { id: "id", name: "newName", isDefault: true };
      const templateGetByIdSpy = {
        id: command.id,
        updateName: sinon.spy(),
        updateIsDefault: sinon.spy(),
        outflows: [],
        budgets: [],
      };
      monthlyTemplateRepositoryStub.getById.resolves(templateGetByIdSpy);
      monthlyTemplateRepositoryStub.getAll.resolves([
        { id: command.id, name: command.name },
        { id: "other-id", name: "otherName" },
      ]);
      const now = new Date("2026-12-13T10:00:00.000Z");
      dateProviderStub.getNow.returns(now);
      const templateSaveSpy = new MonthlyTemplate({ id: command.id, name: command.name, isDefault: true });
      monthlyTemplateRepositoryStub.save.resolves(templateSaveSpy);
      const expectedTemplateOutflows = Symbol("expectedTemplateOutflows");
      monthlyOutflowTemplateRepositoryStub.getAllByTemplateId.resolves(
        expectedTemplateOutflows
      );

      const expectedTemplateBudgets = Symbol("expectedTemplateBudgets");
      monthlyBudgetTemplateRepositoryStub.getAllByTemplateId.resolves(
        expectedTemplateBudgets
      );

      const usecase = new UpdateMonthlyTemplate(
        monthlyTemplateRepositoryStub,
        monthlyOutflowTemplateRepositoryStub,
        monthlyBudgetTemplateRepositoryStub,
        dateProviderStub
      );

      // when
      const monthlyTemplate = await usecase.execute(command);

      // then
      expect(monthlyTemplateRepositoryStub.getById).has.been.calledWith(
        command.id
      );

      expect(templateGetByIdSpy.updateName).has.been.calledWith(command.name);
      expect(templateGetByIdSpy.updateIsDefault).has.been.calledWith(
        command.isDefault
      );

      expect(
        monthlyOutflowTemplateRepositoryStub.getAllByTemplateId
      ).to.have.been.calledOnceWith(command.id);
      expect(
        monthlyBudgetTemplateRepositoryStub.getAllByTemplateId
      ).to.have.been.calledOnceWith(command.id);

      expect(monthlyTemplateRepositoryStub.save).to.have.been.calledOnceWith(
        templateGetByIdSpy
      );

      expect(monthlyTemplate.budgets).to.be.equals(expectedTemplateBudgets);
      expect(monthlyTemplate.outflows).to.be.equals(expectedTemplateOutflows);
      expect(monthlyTemplate.month).to.equal(now);
    });
  
  describe("when another template already has this name", () => {
    it("should throw an error without saving", async () => {
      // given
      const command = { id: "id", name: "Vacances", isDefault: false };
      monthlyTemplateRepositoryStub.getById.resolves({
        id: command.id,
        name: "Hiver",
        updateName: sinon.spy(),
        updateIsDefault: sinon.spy(),
      });
      monthlyTemplateRepositoryStub.getAll.resolves([
        { id: command.id, name: "Hiver" },
        { id: "other-id", name: " vacances " },
      ]);
      const usecase = new UpdateMonthlyTemplate(
        monthlyTemplateRepositoryStub,
        monthlyOutflowTemplateRepositoryStub,
        monthlyBudgetTemplateRepositoryStub,
        dateProviderStub
      );

      // when / then
      await expect(usecase.execute(command)).to.be.rejectedWith(
        MonthlyTemplateNameAlreadyUsedError
      );
      expect(monthlyTemplateRepositoryStub.save).not.to.have.been.called;
    });
  });
});
});
