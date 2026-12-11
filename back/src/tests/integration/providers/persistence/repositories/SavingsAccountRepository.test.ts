import { afterEach, beforeEach } from "mocha";
import { clearDB } from "../../test-helpers.js";
import expect from "../../../../test-helpers.js";
import TypeormSavingsAccountRepository from "../../../../../providers/persistence/repositories/SavingsAccountRepository.js";
import { SavingsAccountDao } from "../../../../../providers/persistence/entities/SavingsAccount.js";
import SavingsAccountOperation, {
  SavingsAccountOperationType,
} from "../../../../../core/models/savings-account/SavingsAccountOperation.js";
import SavingsAccount from "../../../../../core/models/savings-account/SavingsAccount.js";
import IdProvider from "../../../../../providers/IdProvider.js";

const idProvider = new IdProvider();

describe("Integration | Providers | Persistence | Repositories | SavingsAccountRepository", function () {
  const repository = new TypeormSavingsAccountRepository();
  let accountId: string;

  function operation(
    type: SavingsAccountOperationType,
    amount: number,
    date: string,
    id = idProvider.get()
  ) {
    return new SavingsAccountOperation({
      id,
      savingsAccountId: accountId,
      type,
      amount,
      label: null,
      date,
    });
  }

  function accountWith(operations: SavingsAccountOperation[]) {
    return new SavingsAccount({
      id: accountId,
      name: "Livret A Banque Exemple",
      operations,
    });
  }

  async function amount() {
    return Number(
      (await SavingsAccountDao.findOneByOrFail({ id: accountId })).amount
    );
  }

  beforeEach(async () => {
    await clearDB();
    accountId = idProvider.get();
    await SavingsAccountDao.create({
      id: accountId,
      name: "Livret A Banque Exemple",
      amount: 0,
    }).save();
  });

  afterEach(async () => {
    await clearDB();
  });

  it("should recompute the amount when operations are added, edited and deleted", async () => {
    // given
    const initial = operation("deposit", 5000, "2026-10-01");
    const withdrawal = operation("withdrawal", 300.5, "2026-11-10");

    // when / then
    await repository.saveOperation(accountWith([initial]), initial);
    await repository.saveOperation(
      accountWith([initial, withdrawal]),
      withdrawal
    );
    expect(await amount()).to.equal(4699.5);

    const edited = operation("withdrawal", 200, "2026-11-10", withdrawal.id);
    await repository.saveOperation(accountWith([initial, edited]), edited);
    expect(await amount()).to.equal(4800);

    await repository.deleteOperation(accountWith([initial]), withdrawal.id);
    expect(await amount()).to.equal(5000);
  });

  it("should return accounts with their operations sorted by date descending", async () => {
    // given
    const deposit = operation("deposit", 100, "2026-10-01");
    const withdrawal = operation("withdrawal", 20, "2026-11-05");
    await repository.saveOperation(accountWith([deposit]), deposit);
    await repository.saveOperation(
      accountWith([deposit, withdrawal]),
      withdrawal
    );

    // when
    const [account] = await repository.findAll();

    // then
    expect(account.amount).to.equal(80);
    expect(account.operations.map((o) => o.date)).to.deep.equal([
      "2026-11-05",
      "2026-10-01",
    ]);
  });

  it("should return null for an unknown account", async () => {
    expect(await repository.findById(idProvider.get())).to.be.null;
  });
});
