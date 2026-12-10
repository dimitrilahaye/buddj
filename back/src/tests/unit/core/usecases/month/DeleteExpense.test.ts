import { beforeEach } from "mocha";
import sinon from "sinon";
import expect from "../../../../test-helpers.js";
import DeleteExpenseCommand from "../../../../../core/commands/DeleteExpenseCommand.js";
import DeleteExpense from "../../../../../core/usecases/month/DeleteExpense.js";
import { MonthNotFoundError } from "../../../../../core/errors/MonthErrors.js";
import {
  eventPublisherStub,
  monthRepositoryStub,
  resetStubs,
} from "../test-helpers.js";

describe("Unit | Core | Usecases | DeleteExpense", function () {
  beforeEach(() => {
    resetStubs();
  });
  it("should return the month after expense deletion", async function () {
    // given
    const command: DeleteExpenseCommand = {
      monthId: "uuid",
      weeklyId: "uuid",
      expenseId: "uuid",
    };

    const foundMonth = {
      deleteExpenseFromWeeklyBudget: sinon.stub(),
    };
    monthRepositoryStub.getById.withArgs(command.monthId).resolves(foundMonth);

    const usecase = new DeleteExpense(monthRepositoryStub, eventPublisherStub);

    // when
    const month = await usecase.execute(command);

    // then
    expect(
      foundMonth.deleteExpenseFromWeeklyBudget
    ).to.have.been.calledOnceWith(command.weeklyId, command.expenseId);
    // atomic-03 : la suppression et le nouveau solde passent par une seule opération du repository
    expect(monthRepositoryStub.deleteExpense).to.have.been.calledOnceWith(
      foundMonth,
      command.weeklyId,
      command.expenseId
    );
    expect(monthRepositoryStub.updateWeeklyBudgetCurrentBalance).not.to.have
      .been.called;
    expect(eventPublisherStub.publish).to.have.been.calledOnceWithExactly(
      "expenseDeleted",
      { expenseId: command.expenseId }
    );
    expect(month).to.deep.equal(foundMonth);
  });
  it("should throw an error if month is not found", async function () {
    // given
    const command: DeleteExpenseCommand = {
      monthId: "uuid",
      weeklyId: "uuid",
      expenseId: "uuid",
    };

    monthRepositoryStub.getById.withArgs(command.monthId).resolves(null);

    const usecase = new DeleteExpense(monthRepositoryStub, eventPublisherStub);

    // when / then
    await expect(usecase.execute(command)).to.be.rejectedWith(
      MonthNotFoundError
    );
    expect(eventPublisherStub.publish).not.to.have.been.called;
  });
});
