import { afterEach } from "mocha";
import { clearDB } from "../../test-helpers.js";
import expect from "../../../../test-helpers.js";
import OverviewSimulation from "../../../../../core/models/overview-simulation/OverviewSimulation.js";
import TypeormOverviewSimulationRepository from "../../../../../providers/persistence/repositories/OverviewSimulationRepository.js";
import { OverviewSimulationDao } from "../../../../../providers/persistence/entities/OverviewSimulation.js";

const FIRST_ID = "55f5586c-1add-47cd-b34a-de1ef65e9559";
const SECOND_ID = "8b0e6c3a-2f1d-4b7a-9c5e-3d2f1a0b9c8d";

function simulation(id: string, name: string) {
  return new OverviewSimulation({
    id,
    templateName: "📅 Mois classique",
    name,
    salary: 2500.5,
    lines: [
      {
        id: "line-id",
        kind: "charge",
        origin: "template",
        label: "🏠 Loyer",
        amount: 800,
        months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        monthAmounts: [{ month: 8, amount: 850 }],
      },
    ],
    exclusions: [{ lineId: "line-id", month: 3 }],
  });
}

describe("Integration | Providers | Persistence | Repositories | OverviewSimulationRepository", function () {
  const repository = new TypeormOverviewSimulationRepository();

  afterEach(async () => {
    await clearDB();
  });

  it("should save a simulation and find it by id", async () => {
    // given
    const saved = simulation(FIRST_ID, "Année avec voiture");

    // when
    await repository.save(saved);

    // then
    expect(await repository.findById(FIRST_ID)).to.deep.equal(saved);
  });

  it("should return null for an unknown id", async () => {
    // when / then
    expect(await repository.findById(FIRST_ID)).to.be.null;
  });

  it("should replace the content of an existing simulation", async () => {
    // given
    const saved = simulation(FIRST_ID, "Année avec voiture");
    await repository.save(saved);
    saved.update({
      name: "Année sans voiture",
      salary: 2600,
      lines: [],
      exclusions: [],
    });

    // when
    await repository.save(saved);

    // then
    expect(await repository.findById(FIRST_ID)).to.deep.equal(saved);
    expect(await OverviewSimulationDao.count()).to.equal(1);
  });

  it("should return the most recent simulation first", async () => {
    // given
    await repository.save(simulation(FIRST_ID, "Première"));
    await repository.save(simulation(SECOND_ID, "Seconde"));

    // when
    const all = await repository.findAll();

    // then
    expect(all.map((s) => s.name)).to.deep.equal(["Seconde", "Première"]);
  });

  it("should remove a simulation", async () => {
    // given
    await repository.save(simulation(FIRST_ID, "Année avec voiture"));

    // when
    await repository.remove(FIRST_ID);

    // then
    expect(await repository.findById(FIRST_ID)).to.be.null;
  });
});
