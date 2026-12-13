import GetMonthlyTemplateByIdDomainService from "../../domain-services/monthly-template/GetMonthlyTemplateByIdDomainService.js";
import { copyTemplateName } from "../../domain-services/monthly-template/templateNames.js";
import MonthlyTemplate from "../../models/monthly-template/MonthlyTemplate.js";
import IdProvider from "../../ports/providers/IdProvider.js";
import DateProvider from "../../ports/providers/DateProvider.js";
import MonthlyBudgetTemplateRepository from "../../ports/repositories/MonthlyBudgetTemplateRepository.js";
import MonthlyOutflowTemplateRepository from "../../ports/repositories/MonthlyOutflowTemplateRepository.js";
import MonthlyTemplateRepository from "../../ports/repositories/MonthlyTemplateRepository.js";

export interface DuplicateMonthlyTemplateCommand {
  id: string;
}

export default class DuplicateMonthlyTemplate {
  getMonthlyTemplateByIdDomainService: GetMonthlyTemplateByIdDomainService;

  constructor(
    public monthlyTemplateRepository: MonthlyTemplateRepository,
    public monthlyOutflowTemplateRepository: MonthlyOutflowTemplateRepository,
    public monthlyBudgetTemplateRepository: MonthlyBudgetTemplateRepository,
    public idProvider: IdProvider,
    public dateProvider: DateProvider
  ) {
    this.getMonthlyTemplateByIdDomainService =
      new GetMonthlyTemplateByIdDomainService(
        this.monthlyTemplateRepository,
        this.monthlyOutflowTemplateRepository,
        this.monthlyBudgetTemplateRepository
      );
  }

  async execute(
    command: DuplicateMonthlyTemplateCommand
  ): Promise<MonthlyTemplate> {
    const source = await this.getMonthlyTemplateByIdDomainService.execute(
      command.id
    );
    const templates = await this.monthlyTemplateRepository.getAll();
    const copy = source.duplicate({
      name: copyTemplateName(
        source.name,
        templates.map((t) => t.name)
      ),
      newId: () => this.idProvider.get(),
    });

    const created = await this.monthlyTemplateRepository.create(copy);
    return created.assignMonth(this.dateProvider.getNow());
  }
}
