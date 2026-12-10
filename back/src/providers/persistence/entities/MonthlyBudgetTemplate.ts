import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { MonthlyTemplateDao } from "./MonthlyTemplate.js";
import MonthlyTemplate from "../../../core/models/monthly-template/MonthlyTemplate.js";
import MonthlyBudgetTemplate from "../../../core/models/monthly-template/MonthlyBudgetTemplate.js";

@Entity({ name: "monthly_budget_templates" })
export class MonthlyBudgetTemplateDao extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar" })
  name: string;

  @Column({ name: "initial_balance", type: "decimal" })
  initialBalance: number;

  @Column({ name: "monthly_template_id", type: "uuid" })
  monthlyTemplateId: string;

  // Reflète la FK posée en migration, pour que db:generate ne la supprime pas.
  @ManyToOne(() => MonthlyTemplateDao, { onDelete: "CASCADE" })
  @JoinColumn({ name: "monthly_template_id", foreignKeyConstraintName: "FK_monthly_budget_templates_monthly_template_id" })
  monthlyTemplate?: MonthlyTemplateDao;

  static fromDomain(templateId: string, model: MonthlyBudgetTemplate) {
    return MonthlyBudgetTemplateDao.create({
      id: model.id,
      name: model.name,
      initialBalance: Number(model.initialBalance),
      monthlyTemplateId: templateId,
    });
  }

  toDomain(): MonthlyBudgetTemplate {
    return new MonthlyBudgetTemplate({
      id: this.id,
      initialBalance: Number(this.initialBalance),
      name: this.name,
    });
  }
}
