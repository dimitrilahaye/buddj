import sinon from "sinon";
import expect from "../../../../test-helpers.js";
import MonthCreationCommand from "../../../../../core/commands/MonthCreationCommand.js";
import CreateNewMonth from "../../../../../core/usecases/month/CreateNewMonth.js";
import { monthRepositoryStub, resetStubs } from "../test-helpers.js";
import { MonthAlreadyExistsError } from "../../../../../core/errors/MonthErrors.js";

describe("Unit | Core | Usecases | CreateNewMonth", function () {
  afterEach(() => {
    resetStubs();
  });

  it("month-new-02 should refuse a month whose calendar month already exists", async function () {
    // given
    const command: MonthCreationCommand = {
      date: new Date("2026-12-01T00:00:00.000Z"),
      initialBalance: 2000,
      outflows: [],
      weeklyBudgets: [],
    };
    const monthFactoryStub = {
      idProvider: { get: sinon.stub() },
      create: sinon.stub().returns(Symbol("monthFromFactory")),
    };
    monthRepositoryStub.existsForCalendarMonth
      .withArgs(command.date)
      .resolves(true);

    const usecase = new CreateNewMonth(monthRepositoryStub, monthFactoryStub);

    // when / then
    await expect(usecase.execute(command)).to.be.rejectedWith(
      MonthAlreadyExistsError
    );
    expect(monthRepositoryStub.save).to.not.have.been.called;
  });

  it("should return a new created month", async function () {
    // given
    const command: MonthCreationCommand = {
      date: new Date(),
      initialBalance: 2000,
      outflows: [
        {
          label: "outlfow",
          amount: 10.05,
        },
      ],
      weeklyBudgets: [
        {
          name: "Semaine 1",
          initialBalance: 200,
          expenses: [],
        },
      ],
    };
    const monthFactoryStub = {
      idProvider: { get: sinon.stub() },
      create: sinon.stub(),
    };
    const monthFromFactory = Symbol("monthFromFactory");
    monthFactoryStub.create.withArgs(command).returns(monthFromFactory);

    monthRepositoryStub.existsForCalendarMonth.resolves(false);
    const savedMonth = Symbol("savedMonth");
    monthRepositoryStub.save.withArgs(monthFromFactory).resolves(savedMonth);

    const usecase = new CreateNewMonth(monthRepositoryStub, monthFactoryStub);

    // when
    const newMonth = await usecase.execute(command);

    // then
    expect(newMonth).to.deep.equal(savedMonth);
  });
});
