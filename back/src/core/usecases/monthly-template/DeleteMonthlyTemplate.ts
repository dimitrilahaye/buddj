import GetAllMonthlyTemplatesDomainService from "../../domain-services/monthly-template/GetAllMonthlyTemplatesDomainService.js";
import { MonthlyTemplateDoesNotExistError } from "../../errors/MonthlyTemplateErrors.js";
import MonthlyTemplate from "../../models/monthly-template/MonthlyTemplate.js";
import MonthlyBudgetTemplateRepository from "../../ports/repositories/MonthlyBudgetTemplateRepository.js";
import MonthlyOutflowTemplateRepository from "../../ports/repositories/MonthlyOutflowTemplateRepository.js";
import MonthlyTemplateRepository from "../../ports/repositories/MonthlyTemplateRepository.js";
import DateProvider from "../../ports/providers/DateProvider.js";

export interface DeleteMonthlyTemplateCommand {
  id: string;
}

export default class DeleteMonthlyTemplate {
  getAllMonthlyTemplatesDomainService: GetAllMonthlyTemplatesDomainService;

  constructor(
    public monthlyTemplateRepository: MonthlyTemplateRepository,
    public monthlyOutflowTemplateRepository: MonthlyOutflowTemplateRepository,
    public monthlyBudgetTemplateRepository: MonthlyBudgetTemplateRepository,
    public dateProvider: DateProvider
  ) {
    this.getAllMonthlyTemplatesDomainService =
      new GetAllMonthlyTemplatesDomainService(
        this.monthlyTemplateRepository,
        this.monthlyOutflowTemplateRepository,
        this.monthlyBudgetTemplateRepository
      );
  }

  async execute(
    command: DeleteMonthlyTemplateCommand
  ): Promise<MonthlyTemplate[]> {
    const template = await this.monthlyTemplateRepository.getById(command.id);
    if (template === null) {
      throw new MonthlyTemplateDoesNotExistError();
    }

    await this.monthlyTemplateRepository.delete(command.id);

    const now = this.dateProvider.getNow();
    const templates = await this.getAllMonthlyTemplatesDomainService.execute();
    return templates.map((template) => template.assignMonth(now));
  }
}
