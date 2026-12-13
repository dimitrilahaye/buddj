import expect from "../../../../test-helpers.js";
import CreateMonthlyTemplate from "../../../../../core/usecases/monthly-template/CreateMonthlyTemplate.js";
import MonthlyTemplate from "../../../../../core/models/monthly-template/MonthlyTemplate.js";
import {
  idProviderStub,
  dateProviderStub,
  monthlyTemplateRepositoryStub,
  resetStubs,
} from "../test-helpers.js";
import { afterEach } from "mocha";

describe("Unit | Core | Usecases | CreateMonthlyTemplate", function () {
  afterEach(() => {
    resetStubs();
  });

  it("should create an empty, non default template with a free placeholder name", async () => {
    // given
    idProviderStub.get.returns("new-id");
    const now = new Date("2026-12-13T10:00:00.000Z");
    dateProviderStub.getNow.returns(now);
    monthlyTemplateRepositoryStub.getAll.resolves([
      { id: "a", name: "Nouveau template" },
    ]);
    monthlyTemplateRepositoryStub.create.callsFake(async (t) => t);
    const usecase = new CreateMonthlyTemplate(
      monthlyTemplateRepositoryStub,
      idProviderStub,
      dateProviderStub
    );

    // when
    const template = await usecase.execute();

    // then
    expect(template).to.be.instanceOf(MonthlyTemplate);
    expect(template.id).to.equal("new-id");
    expect(template.name).to.equal("Nouveau template 2");
    expect(template.isDefault).to.be.false;
    expect(template.outflows).to.deep.equal([]);
    expect(template.budgets).to.deep.equal([]);
    expect(template.month).to.equal(now);
    expect(monthlyTemplateRepositoryStub.create).to.have.been.calledOnceWith(
      template
    );
  });
});
