import OverviewSimulation from "../../models/overview-simulation/OverviewSimulation.js";

export default interface OverviewSimulationRepository {
  findAll(): Promise<OverviewSimulation[]>;

  findById(id: string): Promise<OverviewSimulation | null>;

  save(simulation: OverviewSimulation): Promise<void>;

  remove(id: string): Promise<void>;
}
