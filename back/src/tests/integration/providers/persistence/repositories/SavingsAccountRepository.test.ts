import { afterEach, beforeEach } from "mocha";
import { clearDB } from "../../test-helpers.js";
import expect from "../../../../test-helpers.js";
import TypeormSavingsAccountRepository from "../../../../../providers/persistence/repositories/SavingsAccountRepository.js";
import { SavingsAccountDao } from "../../../../../providers/persistence/entities/SavingsAccount.js";
import { SavingsAccountOperationDao } from "../../../../../providers/persistence/entities/SavingsAccountOperation.js";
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

  // solde illisible pour Postgres : l'écriture du solde échoue
  function withUnwritableAmount(account: SavingsAccount) {
    Object.defineProperty(account, "amount", { get: () => "not-a-number" });
    return account;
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

  it("should store the balance when operations are added, edited and deleted", async () => {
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

  it("savings-bal-08 should store the balance computed by the domain when an operation is saved", async () => {
    // given
    // le domaine voit un ajout que la table ne contient pas : seul le domaine fait foi
    const deposit = operation("deposit", 5000, "2026-10-01");
    const withdrawal = operation("withdrawal", 300.5, "2026-11-10");

    // when
    await repository.saveOperation(
      accountWith([deposit, withdrawal]),
      withdrawal
    );

    // then
    expect(await amount()).to.equal(4699.5);
  });

  it("savings-bal-09 should store the balance computed by the domain when an operation is deleted", async () => {
    // given
    const deposit = operation("deposit", 100, "2026-10-01");
    const withdrawal = operation("withdrawal", 20, "2026-11-05");
    await repository.saveOperation(accountWith([deposit]), deposit);
    await repository.saveOperation(
      accountWith([deposit, withdrawal]),
      withdrawal
    );
    // le domaine voit un ajout que la table ne contient pas : seul le domaine fait foi
    const unsavedDeposit = operation("deposit", 50, "2026-11-20");

    // when
    await repository.deleteOperation(
      accountWith([deposit, unsavedDeposit]),
      withdrawal.id
    );

    // then
    expect(await amount()).to.equal(150);
  });

  it("savings-bal-08 should not keep the operation when the balance can not be written", async () => {
    // given
    const deposit = operation("deposit", 100, "2026-10-01");

    // when
    await expect(
      repository.saveOperation(withUnwritableAmount(accountWith([deposit])), deposit)
    ).to.be.rejected;

    // then
    expect(await SavingsAccountOperationDao.findOneBy({ id: deposit.id })).to.be
      .null;
  });

  it("savings-bal-09 should keep the operation when the balance can not be written", async () => {
    // given
    const deposit = operation("deposit", 100, "2026-10-01");
    await repository.saveOperation(accountWith([deposit]), deposit);

    // when
    await expect(
      repository.deleteOperation(withUnwritableAmount(accountWith([])), deposit.id)
    ).to.be.rejected;

    // then
    expect(await SavingsAccountOperationDao.findOneBy({ id: deposit.id })).not.to
      .be.null;
  });

  it("savings-bal-10 should expose the balance computed from the operations, not the stored one", async () => {
    // given
    const deposit = operation("deposit", 100, "2026-10-01");
    await repository.saveOperation(accountWith([deposit]), deposit);
    await SavingsAccountDao.update(accountId, { amount: 999 });

    // when
    const found = await repository.findById(accountId);
    const [listed] = await repository.findAll();

    // then
    expect(found?.amount).to.equal(100);
    expect(listed.amount).to.equal(100);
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
