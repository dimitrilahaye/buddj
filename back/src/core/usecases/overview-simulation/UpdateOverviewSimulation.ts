import { OverviewSimulationNotFoundError } from "../../errors/OverviewSimulationErrors.js";
import { OverviewSimulationContent } from "../../models/overview-simulation/OverviewSimulation.js";
import OverviewSimulationRepository from "../../ports/repositories/OverviewSimulationRepository.js";

export type UpdateOverviewSimulationCommand = OverviewSimulationContent & {
  id: string;
};

export default class UpdateOverviewSimulation {
  constructor(public readonly repository: OverviewSimulationRepository) {}

  async execute({ id, ...content }: UpdateOverviewSimulationCommand) {
    const simulation = await this.repository.findById(id);
    if (!simulation) {
      throw new OverviewSimulationNotFoundError();
    }
    simulation.update(content);
    await this.repository.save(simulation);
    return simulation;
  }
}
