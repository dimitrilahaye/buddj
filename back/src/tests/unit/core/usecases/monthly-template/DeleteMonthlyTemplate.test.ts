import expect from "../../../../test-helpers.js";
import DeleteMonthlyTemplate from "../../../../../core/usecases/monthly-template/DeleteMonthlyTemplate.js";
import { MonthlyTemplateDoesNotExistError } from "../../../../../core/errors/MonthlyTemplateErrors.js";
import {
  monthlyBudgetTemplateRepositoryStub,
  monthlyOutflowTemplateRepositoryStub,
  monthlyTemplateRepositoryStub,
  resetStubs,
} from "../test-helpers.js";
import { afterEach } from "mocha";

describe("Unit | Core | Usecases | DeleteMonthlyTemplate", function () {
  afterEach(() => {
    resetStubs();
  });

  function buildUsecase() {
    return new DeleteMonthlyTemplate(
      monthlyTemplateRepositoryStub,
      monthlyOutflowTemplateRepositoryStub,
      monthlyBudgetTemplateRepositoryStub
    );
  }

  describe("when the template does not exist", () => {
    it("should throw an error without deleting anything", async () => {
      // given
      monthlyTemplateRepositoryStub.getById.resolves(null);

      // when / then
      await expect(
        buildUsecase().execute({ id: "unknown-id" })
      ).to.be.rejectedWith(MonthlyTemplateDoesNotExistError);
      expect(monthlyTemplateRepositoryStub.delete).not.to.have.been.called;
    });
  });

  describe("when the template exists", () => {
    it("should delete it and return the remaining templates", async () => {
      // given
      monthlyTemplateRepositoryStub.getById.resolves({ id: "deleted-id" });
      const remaining = { id: "remaining-id", outflows: [], budgets: [] };
      monthlyTemplateRepositoryStub.getAll.resolves([remaining]);
      monthlyOutflowTemplateRepositoryStub.getAllByTemplateId.resolves([]);
      monthlyBudgetTemplateRepositoryStub.getAllByTemplateId.resolves([]);

      // when
      const templates = await buildUsecase().execute({ id: "deleted-id" });

      // then
      expect(monthlyTemplateRepositoryStub.delete).to.have.been.calledOnceWith(
        "deleted-id"
      );
      expect(templates.map((t) => t.id)).to.deep.equal(["remaining-id"]);
    });
  });
});
