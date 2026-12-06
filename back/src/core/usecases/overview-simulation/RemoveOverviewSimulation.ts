import { OverviewSimulationNotFoundError } from "../../errors/OverviewSimulationErrors.js";
import OverviewSimulationRepository from "../../ports/repositories/OverviewSimulationRepository.js";

export interface RemoveOverviewSimulationCommand {
  id: string;
}

export default class RemoveOverviewSimulation {
  constructor(public readonly repository: OverviewSimulationRepository) {}

  async execute(command: RemoveOverviewSimulationCommand) {
    const simulation = await this.repository.findById(command.id);
    if (!simulation) {
      throw new OverviewSimulationNotFoundError();
    }
    await this.repository.remove(simulation.id);
  }
}
