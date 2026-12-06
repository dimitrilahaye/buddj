import expect from "../../../../test-helpers.js";
import GetPendingDebits from "../../../../../core/usecases/month/GetPendingDebits.js";
import { pendingDebitRepositoryStub, resetStubs } from "../test-helpers.js";
import { afterEach } from "mocha";

describe("Unit | Core | Usecases | GetPendingDebits", function () {
  afterEach(() => {
    resetStubs();
  });

  it("should return the pending outflows and budgets", async () => {
    // given
    const pendingDebits = { outflows: [Symbol("outflow")], budgets: [] };
    pendingDebitRepositoryStub.getAll.resolves(pendingDebits);
    const usecase = new GetPendingDebits(pendingDebitRepositoryStub);

    // when
    const result = await usecase.execute();

    // then
    expect(result).to.equal(pendingDebits);
  });
});
