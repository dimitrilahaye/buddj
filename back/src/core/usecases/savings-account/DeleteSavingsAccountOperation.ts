import SavingsAccountRepository from "../../ports/repositories/SavingsAccountRepository.js";
import SavingsAccount from "../../models/savings-account/SavingsAccount.js";
import { DeleteSavingsAccountOperationCommand } from "../../commands/SavingsAccountCommands.js";
import { SavingsAccountNotFoundError } from "../../errors/SavingsAccountErrors.js";

export default class DeleteSavingsAccountOperation {
  constructor(
    public readonly savingsAccountRepository: SavingsAccountRepository
  ) {}

  async execute(
    command: DeleteSavingsAccountOperationCommand
  ): Promise<SavingsAccount> {
    const account = await this.savingsAccountRepository.findById(
      command.savingsAccountId
    );
    if (!account) {
      throw new SavingsAccountNotFoundError();
    }

    account.removeOperation(command.operationId);
    await this.savingsAccountRepository.deleteOperation(
      account,
      command.operationId
    );

    return (await this.savingsAccountRepository.findById(
      command.savingsAccountId
    )) as SavingsAccount;
  }
}
