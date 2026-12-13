import expect from "../../../../test-helpers.js";
import DuplicateMonthlyTemplate from "../../../../../core/usecases/monthly-template/DuplicateMonthlyTemplate.js";
import MonthlyTemplate from "../../../../../core/models/monthly-template/MonthlyTemplate.js";
import MonthlyOutflowTemplate from "../../../../../core/models/monthly-template/MonthlyOutflowTemplate.js";
import { MonthlyTemplateDoesNotExistError } from "../../../../../core/errors/MonthlyTemplateErrors.js";
import {
  idProviderStub,
  dateProviderStub,
  monthlyBudgetTemplateRepositoryStub,
  monthlyOutflowTemplateRepositoryStub,
  monthlyTemplateRepositoryStub,
  resetStubs,
} from "../test-helpers.js";
import { afterEach } from "mocha";

describe("Unit | Core | Usecases | DuplicateMonthlyTemplate", function () {
  afterEach(() => {
    resetStubs();
  });

  function buildUsecase() {
    return new DuplicateMonthlyTemplate(
      monthlyTemplateRepositoryStub,
      monthlyOutflowTemplateRepositoryStub,
      monthlyBudgetTemplateRepositoryStub,
      idProviderStub,
      dateProviderStub
    );
  }

  describe("when the template does not exist", () => {
    it("should throw an error without creating anything", async () => {
      // given
      monthlyTemplateRepositoryStub.getById.resolves(null);

      // when / then
      await expect(buildUsecase().execute({ id: "unknown" })).to.be.rejectedWith(
        MonthlyTemplateDoesNotExistError
      );
      expect(monthlyTemplateRepositoryStub.create).not.to.have.been.called;
    });
  });

  describe("when the template exists", () => {
    it("should create a non default copy with its lines and a free copy name", async () => {
      // given
      monthlyTemplateRepositoryStub.getById.resolves(
        new MonthlyTemplate({ id: "source", name: "Hiver", isDefault: true })
      );
      monthlyOutflowTemplateRepositoryStub.getAllByTemplateId.resolves([
        new MonthlyOutflowTemplate({ id: "o1", label: "Loyer", amount: 800 }),
      ]);
      monthlyBudgetTemplateRepositoryStub.getAllByTemplateId.resolves([]);
      monthlyTemplateRepositoryStub.getAll.resolves([
        { id: "source", name: "Hiver" },
        { id: "other", name: "Hiver (copie)" },
      ]);
      idProviderStub.get.onFirstCall().returns("copy-id");
      idProviderStub.get.onSecondCall().returns("copy-outflow-id");
      monthlyTemplateRepositoryStub.create.callsFake(async (t) => t);
      const now = new Date("2026-12-13T10:00:00.000Z");
      dateProviderStub.getNow.returns(now);

      // when
      const copy = await buildUsecase().execute({ id: "source" });

      // then
      expect(copy.id).to.equal("copy-id");
      expect(copy.name).to.equal("Hiver (copie 2)");
      expect(copy.isDefault).to.be.false;
      expect(copy.month).to.equal(now);
      expect(copy.outflows.map((o) => [o.id, o.label, o.amount])).to.deep.equal([
        ["copy-outflow-id", "Loyer", 800],
      ]);
      expect(monthlyTemplateRepositoryStub.create).to.have.been.calledOnceWith(
        copy
      );
    });
  });
});
