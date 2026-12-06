import MonthlyTemplate from "../../../core/models/monthly-template/MonthlyTemplate.js";
import MonthlyTemplateRepository from "../../../core/ports/repositories/MonthlyTemplateRepository.js";
import { Not } from "typeorm";
import { MonthlyTemplateDao } from "../entities/MonthlyTemplate.js";
import { MonthlyOutflowTemplateDao } from "../entities/MonthlyOutflowTemplate.js";
import { MonthlyBudgetTemplateDao } from "../entities/MonthlyBudgetTemplate.js";

export default class TypeOrmMonthlyTemplateRepository
  implements MonthlyTemplateRepository
{
  async getDefault(): Promise<MonthlyTemplate | null> {
    const template = await MonthlyTemplateDao.findOne({
      where: {
        isDefault: true,
      },
    });
    if (!template) {
      return null;
    }

    return template.toDomain();
  }

  async getAll(): Promise<MonthlyTemplate[]> {
    const templates = await MonthlyTemplateDao.find();

    return templates.map((template) => template.toDomain());
  }

  async getById(id: string): Promise<MonthlyTemplate | null> {
    const template = await MonthlyTemplateDao.findOne({
      where: {
        id,
      },
    });

    if (template === null) {
      return null;
    }
    return template.toDomain();
  }

  async save(template: MonthlyTemplate): Promise<MonthlyTemplate> {
    await MonthlyTemplateDao.getRepository().manager.transaction(
      async (manager) => {
        if (template.isDefault) {
          await manager.update(
            MonthlyTemplateDao,
            { isDefault: true, id: Not(template.id) },
            { isDefault: false }
          );
        }
        await manager.update(MonthlyTemplateDao, template.id, {
          name: template.name,
          isDefault: template.isDefault,
        });
      }
    );
    const updatedTemplate = await MonthlyTemplateDao.findOne({
      where: {
        id: template.id,
      },
    });

    return updatedTemplate.toDomain();
  }

  async delete(id: string): Promise<void> {
    await MonthlyTemplateDao.delete(id);
  }

  async create(template: MonthlyTemplate): Promise<MonthlyTemplate> {
    await MonthlyTemplateDao.getRepository().manager.transaction(
      async (manager) => {
        await manager.save(MonthlyTemplateDao.fromDomain(template));
        await manager.save(
          template.outflows.map((outflow) =>
            MonthlyOutflowTemplateDao.fromDomain(template.id, outflow)
          )
        );
        await manager.save(
          template.budgets.map((budget) =>
            MonthlyBudgetTemplateDao.fromDomain(template.id, budget)
          )
        );
      }
    );
    return template;
  }
}
