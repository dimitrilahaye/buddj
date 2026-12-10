import expect from "../../../../test-helpers.js";
import DeleteMonthCommand from "../../../../../core/commands/DeleteMonthCommand.js";
import DeleteMonth from "../../../../../core/usecases/month/DeleteMonth.js";
import {
  MonthNotArchivedError,
  MonthNotFoundError,
} from "../../../../../core/errors/MonthErrors.js";
import { monthRepositoryStub } from "../test-helpers.js";

describe("Unit | Core | Usecases | DeleteMonth", function () {
  it("month-del-02 should refuse to delete a month that is not archived", async function () {
    // given
    const command: DeleteMonthCommand = {
      monthId: "month-id",
    };
    monthRepositoryStub.getById
      .withArgs(command.monthId)
      .resolves({ id: command.monthId, isArchived: false });
    monthRepositoryStub.delete.resetHistory();

    const usecase = new DeleteMonth(monthRepositoryStub);

    // when / then
    await expect(usecase.execute(command)).to.be.rejectedWith(
      MonthNotArchivedError
    );
    expect(monthRepositoryStub.delete).to.not.have.been.called;
  });

  it("month-del-01 should delete the month and return all archived months", async function () {
    // given
    const command: DeleteMonthCommand = {
      monthId: "month-id",
    };

    const month = { id: command.monthId, isArchived: true };
    monthRepositoryStub.getById.withArgs(command.monthId).resolves(month);
    const allArchivedMonths = Symbol("allArchivedMonths");
    monthRepositoryStub.findAllArchived.resolves(allArchivedMonths);

    const usecase = new DeleteMonth(monthRepositoryStub);

    // when
    const result = await usecase.execute(command);

    // then
    expect(monthRepositoryStub.delete).to.have.been.calledOnceWith(month);
    expect(monthRepositoryStub.findAllArchived).to.have.been.calledOnce;
    expect(result).to.deep.equal(allArchivedMonths);
  });
  it("should throw an error if month is not found", async function () {
    // given
    const command: DeleteMonthCommand = {
      monthId: "month-id",
    };

    monthRepositoryStub.getById.withArgs(command.monthId).resolves(null);

    const usecase = new DeleteMonth(monthRepositoryStub);

    // when / then
    await expect(usecase.execute(command)).to.be.rejectedWith(
      MonthNotFoundError
    );
  });
});
