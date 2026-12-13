import EventPublisher from "../../ports/providers/EventPublisher.js";
import DateProvider from "../../ports/providers/DateProvider.js";
import MonthRepository from "../../ports/repositories/MonthRepository.js";
import { MonthNotFoundError } from "../../errors/MonthErrors.js";
import ManageOutflowsCheckingCommand from "../../commands/ManageOutflowsCheckingCommand.js";
import AccountOutflow from "../../models/month/account/AccountOutflow.js";

export default class ManageOutflowsChecking {
  constructor(
    public monthRepository: MonthRepository,
    public readonly eventPublisher: EventPublisher,
    public readonly dateProvider: DateProvider
  ) {}

  async execute(command: ManageOutflowsCheckingCommand) {
    const month = await this.monthRepository.getById(command.monthId);

    if (month === null) {
      throw new MonthNotFoundError();
    }

    month.updateAccountCurrentBalance(command.currentBalance);

    const now = this.dateProvider.getNow();

    /** Seules les transitions d'état sont suivies : une sortie renvoyée telle quelle ne publie rien */
    const checkedOutflows: AccountOutflow[] = [];
    const uncheckedOutflowIds: string[] = [];

    command.outflows.forEach((outflow) => {
      const wasChecked = month.findOutflow(outflow.id).isChecked;
      if (outflow.isChecked) {
        month.checkOutflow(outflow.id, now);
        if (!wasChecked) {
          checkedOutflows.push(month.findOutflow(outflow.id));
        }
      }
      if (!outflow.isChecked) {
        month.uncheckOutflow(outflow.id);
        if (wasChecked) {
          uncheckedOutflowIds.push(outflow.id);
        }
      }
    });

    await this.monthRepository.updateAccountCurrentBalance(month);

    await this.monthRepository.manageOutflowsChecking(
      command.outflows.map((outflow) => month.findOutflow(outflow.id))
    );

    checkedOutflows.forEach((outflow) =>
      this.eventPublisher.publish("outflowChecked", {
        outflowId: outflow.id,
        label: outflow.label,
        amount: outflow.amount,
        occurredAt: now,
      })
    );
    uncheckedOutflowIds.forEach((outflowId) =>
      this.eventPublisher.publish("outflowUnchecked", { outflowId })
    );

    return month;
  }
}
