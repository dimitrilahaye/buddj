import { BaseEntity, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { MonthlyTemplateDao } from "./MonthlyTemplate.js";
import MonthlyOutflowTemplate from "../../../core/models/monthly-template/MonthlyOutflowTemplate.js";
import MonthlyTemplate from "../../../core/models/monthly-template/MonthlyTemplate.js";

@Entity({ name: "monthly_outflow_templates" })
export class MonthlyOutflowTemplateDao extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar" })
  label: string;

  @Column({ type: "decimal" })
  amount: number;

  @Column({ name: "monthly_template_id", type: "uuid" })
  monthlyTemplateId: string;

  // Reflète la FK posée en migration, pour que db:generate ne la supprime pas.
  @ManyToOne(() => MonthlyTemplateDao, { onDelete: "CASCADE" })
  @JoinColumn({ name: "monthly_template_id", foreignKeyConstraintName: "FK_monthly_outflow_templates_monthly_template_id" })
  monthlyTemplate?: MonthlyTemplateDao;

  static fromDomain(templateId: string, model: MonthlyOutflowTemplate) {
    return MonthlyOutflowTemplateDao.create({
      id: model.id,
      label: model.label,
      amount: Number(model.amount),
      monthlyTemplateId: templateId,
    });
  }

  toDomain(): MonthlyOutflowTemplate {
    return new MonthlyOutflowTemplate({
      id: this.id,
      amount: Number(this.amount),
      label: this.label,
    });
  }
}
