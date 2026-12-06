import OverviewSimulation, {
  OverviewSimulationContent,
} from "../../models/overview-simulation/OverviewSimulation.js";
import IdProvider from "../../ports/providers/IdProvider.js";
import OverviewSimulationRepository from "../../ports/repositories/OverviewSimulationRepository.js";

export type CreateOverviewSimulationCommand = OverviewSimulationContent & {
  templateName: string | null;
};

export default class CreateOverviewSimulation {
  constructor(
    public readonly idProvider: IdProvider,
    public readonly repository: OverviewSimulationRepository
  ) {}

  async execute(command: CreateOverviewSimulationCommand) {
    const simulation = new OverviewSimulation({
      id: this.idProvider.get(),
      ...command,
    });
    await this.repository.save(simulation);
    return simulation;
  }
}
