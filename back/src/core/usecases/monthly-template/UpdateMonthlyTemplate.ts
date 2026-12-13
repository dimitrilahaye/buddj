import SaveMonthlyTemplateDomainService from "../../domain-services/monthly-template/SaveMonthlyTemplateDomainService.js";
import {
  MonthlyTemplateDoesNotExistError,
  MonthlyTemplateNameAlreadyUsedError,
} from "../../errors/MonthlyTemplateErrors.js";
import { isSameTemplateName } from "../../domain-services/monthly-template/templateNames.js";
import MonthlyBudgetTemplateRepository from "../../ports/repositories/MonthlyBudgetTemplateRepository.js";
import MonthlyOutflowTemplateRepository from "../../ports/repositories/MonthlyOutflowTemplateRepository.js";
import MonthlyTemplateRepository from "../../ports/repositories/MonthlyTemplateRepository.js";
import DateProvider from "../../ports/providers/DateProvider.js";

export interface UpdateMonthlyTemplateCommand {
  id: string;
  name: string;
  isDefault: boolean;
}

export default class UpdateMonthlyTemplate {
  saveMonthlyTemplateDomainService: SaveMonthlyTemplateDomainService;

  constructor(
    public monthlyTemplateRepository: MonthlyTemplateRepository,
    public monthlyOutflowTemplateRepository: MonthlyOutflowTemplateRepository,
    public monthlyBudgetTemplateRepository: MonthlyBudgetTemplateRepository,
    public dateProvider: DateProvider
  ) {
    this.saveMonthlyTemplateDomainService =
      new SaveMonthlyTemplateDomainService(
        this.monthlyTemplateRepository,
        this.monthlyOutflowTemplateRepository,
        this.monthlyBudgetTemplateRepository
      );
  }

  async execute(command: UpdateMonthlyTemplateCommand) {
    const template = await this.monthlyTemplateRepository.getById(command.id);

    if (template === null) {
      throw new MonthlyTemplateDoesNotExistError();
    }

    const templates = await this.monthlyTemplateRepository.getAll();
    const nameIsTaken = templates.some(
      (other) =>
        other.id !== template.id && isSameTemplateName(other.name, command.name)
    );
    if (nameIsTaken) {
      throw new MonthlyTemplateNameAlreadyUsedError();
    }

    template.updateName(command.name);
    template.updateIsDefault(command.isDefault);

    const saved = await this.saveMonthlyTemplateDomainService.execute(template);
    return saved.assignMonth(this.dateProvider.getNow());
  }
}
