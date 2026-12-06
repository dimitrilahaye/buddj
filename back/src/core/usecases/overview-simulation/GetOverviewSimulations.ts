import OverviewSimulationRepository from "../../ports/repositories/OverviewSimulationRepository.js";

export default class GetOverviewSimulations {
  constructor(public readonly repository: OverviewSimulationRepository) {}

  async execute() {
    return this.repository.findAll();
  }
}
