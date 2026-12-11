import expect from "../../../../test-helpers.js";
import SavingsAccount from "../../../../../core/models/savings-account/SavingsAccount.js";
import SavingsAccountOperation, {
  SavingsAccountOperationType,
} from "../../../../../core/models/savings-account/SavingsAccountOperation.js";
import { SavingsAccountOperationNotFoundError } from "../../../../../core/errors/SavingsAccountErrors.js";

function operation(id: string, type: SavingsAccountOperationType, amount: number) {
  return new SavingsAccountOperation({
    id,
    savingsAccountId: "account-id",
    type,
    amount,
    label: null,
    date: "2026-11-01",
  });
}

function account(operations: SavingsAccountOperation[]) {
  return new SavingsAccount({
    id: "account-id",
    name: "Livret A Banque Exemple",
    operations,
  });
}

describe("Unit | Core | Models | SavingsAccount", function () {
  describe("#amount", function () {
    it("savings-bal-01 should be the deposits minus the withdrawals", function () {
      // given
      const savingsAccount = account([
        operation("op-1", "deposit", 100),
        operation("op-2", "deposit", 50),
        operation("op-3", "withdrawal", 30),
      ]);

      // when
      const amount = savingsAccount.amount;

      // then
      expect(amount).to.equal(120);
    });

    it("savings-bal-01 should be rounded to the cent", function () {
      // given
      const savingsAccount = account([
        operation("op-1", "deposit", 0.1),
        operation("op-2", "deposit", 0.2),
      ]);

      // when
      const amount = savingsAccount.amount;

      // then
      expect(amount).to.equal(0.3);
    });

    it("savings-bal-02 should be 0 without any operation", function () {
      // given
      const savingsAccount = account([]);

      // when
      const amount = savingsAccount.amount;

      // then
      expect(amount).to.equal(0);
    });
  });

  describe("#addOperation", function () {
    it("savings-bal-03 should update the amount, even below 0", function () {
      // given
      const savingsAccount = account([operation("op-1", "deposit", 100)]);

      // when
      savingsAccount.addOperation(operation("op-2", "withdrawal", 150));

      // then
      expect(savingsAccount.amount).to.equal(-50);
    });
  });

  describe("#updateOperation", function () {
    it("savings-bal-04 should count a deposit turned into a withdrawal as a withdrawal", function () {
      // given
      const savingsAccount = account([operation("op-1", "deposit", 50)]);

      // when
      savingsAccount.updateOperation(operation("op-1", "withdrawal", 50));

      // then
      expect(savingsAccount.amount).to.equal(-50);
    });

    it("savings-bal-04 should count the new amount of the operation", function () {
      // given
      const savingsAccount = account([operation("op-1", "deposit", 50)]);

      // when
      savingsAccount.updateOperation(operation("op-1", "deposit", 80));

      // then
      expect(savingsAccount.amount).to.equal(80);
    });

    it("savings-bal-04 should keep the amount when only the date and the label change", function () {
      // given
      const savingsAccount = account([operation("op-1", "deposit", 50)]);

      // when
      savingsAccount.updateOperation(
        new SavingsAccountOperation({
          id: "op-1",
          savingsAccountId: "account-id",
          type: "deposit",
          amount: 50,
          label: "Prime",
          date: "2026-12-15",
        })
      );

      // then
      expect(savingsAccount.amount).to.equal(50);
    });

    it("savings-bal-06 should refuse an operation that is not in the account", function () {
      // given
      const savingsAccount = account([operation("op-1", "deposit", 50)]);

      // when
      const update = () =>
        savingsAccount.updateOperation(operation("unknown", "deposit", 80));

      // then
      expect(update).to.throw(SavingsAccountOperationNotFoundError);
      expect(savingsAccount.amount).to.equal(50);
    });
  });

  describe("#removeOperation", function () {
    it("savings-bal-05 should not count the removed operation anymore", function () {
      // given
      const savingsAccount = account([
        operation("op-1", "deposit", 100),
        operation("op-2", "withdrawal", 30),
      ]);

      // when
      savingsAccount.removeOperation("op-2");

      // then
      expect(savingsAccount.amount).to.equal(100);
    });

    it("savings-bal-06 should refuse an operation that is not in the account", function () {
      // given
      const savingsAccount = account([operation("op-1", "deposit", 100)]);

      // when
      const remove = () => savingsAccount.removeOperation("unknown");

      // then
      expect(remove).to.throw(SavingsAccountOperationNotFoundError);
    });
  });
});
