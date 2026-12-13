import expect from "../../../../test-helpers.js";
import CorrectCurrentBalance, {
  CorrectCurrentBalanceCommand,
} from "../../../../../core/usecases/month/CorrectCurrentBalance.js";
import { MonthNotFoundError } from "../../../../../core/errors/MonthErrors.js";
import Month from "../../../../../core/models/month/Month.js";
import Account from "../../../../../core/models/month/account/Account.js";
import AccountOutflow from "../../../../../core/models/month/account/AccountOutflow.js";
import { monthRepositoryStub } from "../test-helpers.js";

describe("Unit | Core | Usecases | CorrectCurrentBalance", function () {
  it("balance-correct-01 should record the gap with the typed balance and persist it", async function () {
    // given
    const month = new Month({
      id: "month-id",
      date: new Date("2026-12-01T00:00:00.000Z"),
      account: new Account({
        id: "account-id",
        startingBalance: 2000,
        outflows: [
          new AccountOutflow({ id: "loyer", label: "Loyer", amount: 800, isChecked: true }),
        ],
        weeklyBudgets: [],
      }),
    });
    monthRepositoryStub.getById.withArgs("month-id").resolves(month);
    const command: CorrectCurrentBalanceCommand = {
      monthId: "month-id",
      currentBalance: 1500,
    };
    const usecase = new CorrectCurrentBalance(monthRepositoryStub);

    // when
    const updatedMonth = await usecase.execute(command);

    // then
    expect(updatedMonth.account.currentBalance).to.equal(1500);
    expect(updatedMonth.account.balanceAdjustment).to.equal(300);
    expect(
      monthRepositoryStub.updateAccountBalanceAdjustment.calledOnceWithExactly(month)
    ).to.be.true;
  });

  it("balance-correct-02 should throw when the month does not exist", async function () {
    monthRepositoryStub.getById.withArgs("month-id").resolves(null);
    const usecase = new CorrectCurrentBalance(monthRepositoryStub);

    await expect(
      usecase.execute({ monthId: "month-id", currentBalance: 1500 })
    ).to.be.rejectedWith(MonthNotFoundError);
  });
});
