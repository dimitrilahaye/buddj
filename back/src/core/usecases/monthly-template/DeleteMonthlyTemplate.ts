import GetAllMonthlyTemplatesDomainService from "../../domain-services/monthly-template/GetAllMonthlyTemplatesDomainService.js";
import { MonthlyTemplateDoesNotExistError } from "../../errors/MonthlyTemplateErrors.js";
import MonthlyTemplate from "../../models/monthly-template/MonthlyTemplate.js";
import MonthlyBudgetTemplateRepository from "../../ports/repositories/MonthlyBudgetTemplateRepository.js";
import MonthlyOutflowTemplateRepository from "../../ports/repositories/MonthlyOutflowTemplateRepository.js";
import MonthlyTemplateRepository from "../../ports/repositories/MonthlyTemplateRepository.js";

export interface DeleteMonthlyTemplateCommand {
  id: string;
}

export default class DeleteMonthlyTemplate {
  getAllMonthlyTemplatesDomainService: GetAllMonthlyTemplatesDomainService;

  constructor(
    public monthlyTemplateRepository: MonthlyTemplateRepository,
    public monthlyOutflowTemplateRepository: MonthlyOutflowTemplateRepository,
    public monthlyBudgetTemplateRepository: MonthlyBudgetTemplateRepository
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

    return this.getAllMonthlyTemplatesDomainService.execute();
  }
}
