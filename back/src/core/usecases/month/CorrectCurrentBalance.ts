import MonthRepository from "../../ports/repositories/MonthRepository.js";
import { MonthNotFoundError } from "../../errors/MonthErrors.js";

export interface CorrectCurrentBalanceCommand {
  monthId: string;
  currentBalance: number;
}

export default class CorrectCurrentBalance {
  constructor(public readonly monthRepository: MonthRepository) {}

  async execute(command: CorrectCurrentBalanceCommand) {
    const month = await this.monthRepository.getById(command.monthId);

    if (month === null) {
      throw new MonthNotFoundError();
    }

    month.correctAccountCurrentBalance(command.currentBalance);

    await this.monthRepository.updateAccountBalanceAdjustment(month);

    return month;
  }
}
