import { beforeEach } from "mocha";
import expect from "../../../../test-helpers.js";
import SuggestLabels from "../../../../../core/usecases/label-suggestion/SuggestLabels.js";
import { labelUsageRepositoryStub, resetStubs } from "../test-helpers.js";

describe("Unit | Core | Usecases | SuggestLabels", function () {
  let usecase: SuggestLabels;

  beforeEach(() => {
    resetStubs();
    usecase = new SuggestLabels(labelUsageRepositoryStub);
  });

  it("should suggest labels among the usages of every source", async function () {
    // given
    labelUsageRepositoryStub.findAll.resolves([
      { label: "🛒 Courses", count: 2, lastUsedAt: new Date("2026-12-01") },
      { label: "🏠 Loyer", count: 1, lastUsedAt: null },
    ]);

    // when
    const suggestions = await usecase.execute({ query: "cou" });

    // then
    expect(suggestions).to.deep.equal([{ emoji: "🛒", text: "Courses" }]);
  });

  it("sugg-01 should not read the usages below 3 characters", async function () {
    // given
    labelUsageRepositoryStub.findAll.resolves([
      { label: "🛒 Courses", count: 2, lastUsedAt: null },
    ]);

    // when
    const suggestions = await usecase.execute({ query: " co " });

    // then
    expect(suggestions).to.deep.equal([]);
    expect(labelUsageRepositoryStub.findAll).not.to.have.been.called;
  });
});
