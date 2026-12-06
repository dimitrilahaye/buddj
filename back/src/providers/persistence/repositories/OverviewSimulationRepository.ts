import OverviewSimulation from "../../../core/models/overview-simulation/OverviewSimulation.js";
import OverviewSimulationRepository from "../../../core/ports/repositories/OverviewSimulationRepository.js";
import { OverviewSimulationDao } from "../entities/OverviewSimulation.js";

export default class TypeormOverviewSimulationRepository
  implements OverviewSimulationRepository
{
  /** La plus récente en premier. */
  async findAll(): Promise<OverviewSimulation[]> {
    const daos = await OverviewSimulationDao.find({
      order: { createdAt: "DESC" },
    });
    return daos.map((dao) => dao.toDomain());
  }

  async findById(id: string): Promise<OverviewSimulation | null> {
    const dao = await OverviewSimulationDao.findOneBy({ id });
    return dao ? dao.toDomain() : null;
  }

  async save(simulation: OverviewSimulation): Promise<void> {
    await OverviewSimulationDao.fromDomain(simulation).save();
  }

  async remove(id: string): Promise<void> {
    await OverviewSimulationDao.delete(id);
  }
}
