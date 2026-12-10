import { BaseEntity, Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import MonthlyTemplate from "../../../core/models/monthly-template/MonthlyTemplate.js";

@Entity({ name: "monthly_templates" })
@Index("UQ_monthly_templates_single_default", ["isDefault"], { unique: true, where: '"is_default" = true' })
export class MonthlyTemplateDao extends BaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "varchar" })
  name: string;

  @Column({ name: "is_default", type: "boolean" })
  isDefault: boolean;

  static fromDomain(model: MonthlyTemplate) {
    return MonthlyTemplateDao.create({
      id: model.id,
      name: model.name,
      isDefault: model.isDefault,
    });
  }

  toDomain(): MonthlyTemplate {
    return new MonthlyTemplate({
      id: this.id,
      isDefault: this.isDefault,
      name: this.name,
    });
  }
}
