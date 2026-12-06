import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
} from "typeorm";
import OverviewSimulation, {
  OverviewSimulationExclusion,
  OverviewSimulationLine,
} from "../../../core/models/overview-simulation/OverviewSimulation.js";

/** Hors cycle de vie des mois et des templates : copie figée, aucun lien vers les autres tables. */
@Entity({ name: "overview_simulations" })
export class OverviewSimulationDao extends BaseEntity {
  @PrimaryColumn("uuid")
  id: string;

  @Column({ type: "varchar" })
  name: string;

  @Column({ type: "decimal" })
  salary: number;

  @Column({ type: "varchar", name: "template_name", nullable: true })
  templateName: string | null;

  @Column({ type: "jsonb", default: [] })
  lines: OverviewSimulationLine[];

  @Column({ type: "jsonb", default: [] })
  exclusions: OverviewSimulationExclusion[];

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;

  static fromDomain(model: OverviewSimulation) {
    return OverviewSimulationDao.create({
      id: model.id,
      name: model.name,
      salary: model.salary,
      templateName: model.templateName,
      lines: model.lines,
      exclusions: model.exclusions,
    });
  }

  toDomain(): OverviewSimulation {
    return new OverviewSimulation({
      id: this.id,
      name: this.name,
      salary: Number(this.salary),
      templateName: this.templateName,
      lines: this.lines,
      exclusions: this.exclusions,
    });
  }
}
