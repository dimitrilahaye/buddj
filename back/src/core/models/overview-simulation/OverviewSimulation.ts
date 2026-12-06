import { OverviewSimulationNameCanNotBeEmptyError } from "../../errors/OverviewSimulationErrors.js";

export type OverviewSimulationLineKind = "charge" | "budget";
export type OverviewSimulationLineOrigin = "template" | "annual" | "added";

/** Montant propre à un mois (0 = janvier), prioritaire sur le montant de base de la ligne. */
export type OverviewSimulationMonthAmount = { month: number; amount: number };

/** Ligne copiée du template ou des sorties annuelles à la création, ou ajoutée dans la simulation. */
export type OverviewSimulationLine = {
  id: string;
  kind: OverviewSimulationLineKind;
  origin: OverviewSimulationLineOrigin;
  label: string;
  amount: number;
  months: number[];
  monthAmounts: OverviewSimulationMonthAmount[];
};

/** Ligne de la simulation exclue du total d'un mois. */
export type OverviewSimulationExclusion = { lineId: string; month: number };

export type OverviewSimulationContent = {
  name: string;
  salary: number;
  lines: OverviewSimulationLine[];
  exclusions: OverviewSimulationExclusion[];
};

/**
 * Simulation de la vue d'ensemble sur une année : copie figée du template par défaut et des sorties annuelles,
 * salaire, lignes ajoutées, montants modifiés et exclusions.
 */
export default class OverviewSimulation {
  public id: string;
  public templateName: string | null;
  public name: string;
  public salary: number;
  public lines: OverviewSimulationLine[];
  public exclusions: OverviewSimulationExclusion[];

  constructor({
    id,
    templateName,
    ...content
  }: OverviewSimulationContent & { id: string; templateName: string | null }) {
    this.id = id;
    this.templateName = templateName;
    this.name = "";
    this.salary = 0;
    this.lines = [];
    this.exclusions = [];
    this.update(content);
  }

  /** Remplace le contenu ; le nom du template copié à la création ne change pas. */
  update({ name, salary, lines, exclusions }: OverviewSimulationContent) {
    const trimmedName = name.trim();
    if (trimmedName.length === 0) {
      throw new OverviewSimulationNameCanNotBeEmptyError();
    }
    this.name = trimmedName;
    this.salary = salary;
    this.lines = lines;
    this.exclusions = exclusions;
  }
}
