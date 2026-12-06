import { OverviewSimulationNotFoundError } from "../../errors/OverviewSimulationErrors.js";
import OverviewSimulationRepository from "../../ports/repositories/OverviewSimulationRepository.js";

export interface GetOverviewSimulationCommand {
  id: string;
}

export default class GetOverviewSimulation {
  constructor(public readonly repository: OverviewSimulationRepository) {}

  async execute(command: GetOverviewSimulationCommand) {
    const simulation = await this.repository.findById(command.id);
    if (!simulation) {
      throw new OverviewSimulationNotFoundError();
    }
    return simulation;
  }
}
