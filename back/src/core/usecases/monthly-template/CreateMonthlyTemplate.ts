import { nextAvailableTemplateName } from "../../domain-services/monthly-template/templateNames.js";
import MonthlyTemplate from "../../models/monthly-template/MonthlyTemplate.js";
import IdProvider from "../../ports/providers/IdProvider.js";
import DateProvider from "../../ports/providers/DateProvider.js";
import MonthlyTemplateRepository from "../../ports/repositories/MonthlyTemplateRepository.js";

export const NEW_TEMPLATE_NAME = "Nouveau template";

export default class CreateMonthlyTemplate {
  constructor(
    public monthlyTemplateRepository: MonthlyTemplateRepository,
    public idProvider: IdProvider,
    public dateProvider: DateProvider
  ) {}

  async execute(): Promise<MonthlyTemplate> {
    const templates = await this.monthlyTemplateRepository.getAll();
    const template = new MonthlyTemplate({
      id: this.idProvider.get(),
      name: nextAvailableTemplateName(
        NEW_TEMPLATE_NAME,
        templates.map((t) => t.name)
      ),
      isDefault: false,
    });

    const created = await this.monthlyTemplateRepository.create(template);
    return created.assignMonth(this.dateProvider.getNow());
  }
}
