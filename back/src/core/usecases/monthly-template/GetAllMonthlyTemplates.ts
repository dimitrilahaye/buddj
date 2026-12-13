import GetAllMonthlyTemplatesDomainService from "../../domain-services/monthly-template/GetAllMonthlyTemplatesDomainService.js";
import MonthlyTemplate from "../../models/monthly-template/MonthlyTemplate.js";
import MonthlyBudgetTemplateRepository from "../../ports/repositories/MonthlyBudgetTemplateRepository.js";
import MonthlyOutflowTemplateRepository from "../../ports/repositories/MonthlyOutflowTemplateRepository.js";
import MonthlyTemplateRepository from "../../ports/repositories/MonthlyTemplateRepository.js";
import DateProvider from "../../ports/providers/DateProvider.js";

export default class GetAllMonthlyTemplates {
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

  async execute(): Promise<MonthlyTemplate[]> {
    const now = this.dateProvider.getNow();
    const templates = await this.getAllMonthlyTemplatesDomainService.execute();
    return templates.map((template) => template.assignMonth(now));
  }
}
