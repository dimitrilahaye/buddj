import type { OverviewSimulation } from './overview-projection.js';

/** Simulation enregistrée : le contenu de la vue d’ensemble et son identifiant. */
export type OverviewSimulationView = OverviewSimulation & { id: string };

export interface OverviewSimulationService {
  /** La plus récente en premier. */
  getAll(): Promise<OverviewSimulationView[]>;
  create(simulation: OverviewSimulation): Promise<OverviewSimulationView>;
  /** Remplace tout le contenu ; le nom du template copié ne change pas. */
  update(input: { id: string; simulation: OverviewSimulation }): Promise<OverviewSimulationView>;
  remove(input: { id: string }): Promise<void>;
}
