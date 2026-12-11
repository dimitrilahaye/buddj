import SavingsAccount from "../../../core/models/savings-account/SavingsAccount.js";
import SavingsAccountOperation from "../../../core/models/savings-account/SavingsAccountOperation.js";
import SavingsAccountRepository from "../../../core/ports/repositories/SavingsAccountRepository.js";
import { SavingsAccountDao } from "../entities/SavingsAccount.js";
import { SavingsAccountOperationDao } from "../entities/SavingsAccountOperation.js";

const OPERATIONS_ORDER = { date: "DESC", createdAt: "DESC" } as const;

export default class TypeormSavingsAccountRepository
  implements SavingsAccountRepository
{
  async findAll(): Promise<SavingsAccount[]> {
    const [accounts, operations] = await Promise.all([
      SavingsAccountDao.find({ order: { name: "ASC" } }),
      SavingsAccountOperationDao.find({ order: OPERATIONS_ORDER }),
    ]);
    return accounts.map((account) =>
      account.toDomain(
        operations
          .filter((operation) => operation.savingsAccountId === account.id)
          .map((operation) => operation.toDomain())
      )
    );
  }

  async findById(savingsAccountId: string): Promise<SavingsAccount | null> {
    const account = await SavingsAccountDao.findOneBy({ id: savingsAccountId });
    if (!account) {
      return null;
    }
    const operations = await SavingsAccountOperationDao.find({
      where: { savingsAccountId },
      order: OPERATIONS_ORDER,
    });
    return account.toDomain(operations.map((operation) => operation.toDomain()));
  }

  async saveOperation(
    account: SavingsAccount,
    operation: SavingsAccountOperation
  ): Promise<void> {
    await SavingsAccountOperationDao.getRepository().manager.transaction(
      async (manager) => {
        await manager.save(SavingsAccountOperationDao.fromDomain(operation));
        await manager.update(SavingsAccountDao, account.id, {
          amount: account.amount,
        });
      }
    );
  }

  async deleteOperation(
    account: SavingsAccount,
    operationId: string
  ): Promise<void> {
    await SavingsAccountOperationDao.getRepository().manager.transaction(
      async (manager) => {
        await manager.delete(SavingsAccountOperationDao, {
          id: operationId,
          savingsAccountId: account.id,
        });
        await manager.update(SavingsAccountDao, account.id, {
          amount: account.amount,
        });
      }
    );
  }
}
