import MonthRepository from "../../ports/repositories/MonthRepository.js";
import DeleteMonthCommand from "../../commands/DeleteMonthCommand.js";
import {
  MonthNotArchivedError,
  MonthNotFoundError,
} from "../../errors/MonthErrors.js";

export default class DeleteMonth {
  constructor(public monthRepository: MonthRepository) {}

  async execute(command: DeleteMonthCommand) {
    const month = await this.monthRepository.getById(command.monthId);

    if (month === null) {
      throw new MonthNotFoundError();
    }

    if (!month.isArchived) {
      throw new MonthNotArchivedError();
    }

    await this.monthRepository.delete(month);

    return await this.monthRepository.findAllArchived();
  }
}
