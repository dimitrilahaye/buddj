import GetMonthlyTemplateByIdDomainService from "../../domain-services/monthly-template/GetMonthlyTemplateByIdDomainService.js";
import MonthlyBudgetTemplateRepository from "../../ports/repositories/MonthlyBudgetTemplateRepository.js";
import MonthlyOutflowTemplateRepository from "../../ports/repositories/MonthlyOutflowTemplateRepository.js";
import MonthlyTemplateRepository from "../../ports/repositories/MonthlyTemplateRepository.js";
import DateProvider from "../../ports/providers/DateProvider.js";

export interface DeleteMonthlyOutflowCommand {
  templateId: string;
  outflowId: string;
}

export default class DeleteMonthlyOutflow {
  getMonthlyTemplateByIdDomainService: GetMonthlyTemplateByIdDomainService;

  constructor(
    public monthlyTemplateRepository: MonthlyTemplateRepository,
    public monthlyOutflowTemplateRepository: MonthlyOutflowTemplateRepository,
    public monthlyBudgetTemplateRepository: MonthlyBudgetTemplateRepository,
    public dateProvider: DateProvider
  ) {
    this.getMonthlyTemplateByIdDomainService =
      new GetMonthlyTemplateByIdDomainService(
        this.monthlyTemplateRepository,
        this.monthlyOutflowTemplateRepository,
        this.monthlyBudgetTemplateRepository
      );
  }

  async execute(command: DeleteMonthlyOutflowCommand) {
    const template = await this.getMonthlyTemplateByIdDomainService.execute(
      command.templateId
    );

    template.removeOutflow(command.outflowId);

    await this.monthlyOutflowTemplateRepository.deleteById(command.outflowId);

    return template.assignMonth(this.dateProvider.getNow());
  }
}
