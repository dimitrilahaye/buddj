import sinon from "sinon";
import { beforeEach } from "mocha";
import expect from "../../../../test-helpers.js";
import OverviewSimulation from "../../../../../core/models/overview-simulation/OverviewSimulation.js";
import GetOverviewSimulations from "../../../../../core/usecases/overview-simulation/GetOverviewSimulations.js";
import GetOverviewSimulation from "../../../../../core/usecases/overview-simulation/GetOverviewSimulation.js";
import CreateOverviewSimulation from "../../../../../core/usecases/overview-simulation/CreateOverviewSimulation.js";
import UpdateOverviewSimulation from "../../../../../core/usecases/overview-simulation/UpdateOverviewSimulation.js";
import RemoveOverviewSimulation from "../../../../../core/usecases/overview-simulation/RemoveOverviewSimulation.js";
import {
  OverviewSimulationNameCanNotBeEmptyError,
  OverviewSimulationNotFoundError,
} from "../../../../../core/errors/OverviewSimulationErrors.js";

const repository = {
  findAll: sinon.stub(),
  findById: sinon.stub(),
  save: sinon.stub(),
  remove: sinon.stub(),
};
const idProvider = { get: sinon.stub() };

const content = {
  name: "Année avec voiture",
  salary: 2500,
  lines: [
    {
      id: "line-id",
      kind: "budget" as const,
      origin: "added" as const,
      label: "⛽ Essence",
      amount: 120,
      months: [5, 6],
      monthAmounts: [],
    },
  ],
  exclusions: [{ lineId: "line-id", month: 6 }],
};

function existing() {
  return new OverviewSimulation({
    id: "simulation-id",
    templateName: "📅 Mois classique",
    ...content,
  });
}

describe("Unit | Core | Usecases | OverviewSimulation", function () {
  beforeEach(() => {
    repository.findAll.reset();
    repository.findById.reset();
    repository.save.reset();
    repository.remove.reset();
    idProvider.get.reset();
  });

  describe("GetOverviewSimulations", function () {
    it("should return every simulation", async function () {
      // given
      repository.findAll.resolves([existing()]);

      // when
      const result = await new GetOverviewSimulations(repository).execute();

      // then
      expect(result).to.deep.equal([existing()]);
    });
  });

  describe("GetOverviewSimulation", function () {
    it("should return the simulation", async function () {
      // given
      repository.findById.withArgs("simulation-id").resolves(existing());

      // when
      const result = await new GetOverviewSimulation(repository).execute({
        id: "simulation-id",
      });

      // then
      expect(result).to.deep.equal(existing());
    });

    it("should throw when the simulation does not exist", async function () {
      // given
      repository.findById.resolves(null);

      // when / then
      await expect(
        new GetOverviewSimulation(repository).execute({ id: "unknown" })
      ).to.be.rejectedWith(OverviewSimulationNotFoundError);
    });
  });

  describe("CreateOverviewSimulation", function () {
    it("should save a new simulation with a generated id", async function () {
      // given
      idProvider.get.returns("simulation-id");

      // when
      const result = await new CreateOverviewSimulation(
        idProvider,
        repository
      ).execute({ templateName: "📅 Mois classique", ...content });

      // then
      expect(result).to.deep.equal(existing());
      expect(repository.save).to.have.been.calledOnceWithExactly(result);
    });

    it("should not save a simulation without a name", async function () {
      // given
      idProvider.get.returns("simulation-id");

      // when / then
      await expect(
        new CreateOverviewSimulation(idProvider, repository).execute({
          templateName: null,
          ...content,
          name: "",
        })
      ).to.be.rejectedWith(OverviewSimulationNameCanNotBeEmptyError);
      expect(repository.save).not.to.have.been.called;
    });
  });

  describe("UpdateOverviewSimulation", function () {
    it("should replace the content and save it", async function () {
      // given
      repository.findById.withArgs("simulation-id").resolves(existing());

      // when
      const result = await new UpdateOverviewSimulation(repository).execute({
        id: "simulation-id",
        name: "Année sans voiture",
        salary: 2600,
        lines: [],
        exclusions: [],
      });

      // then
      expect(result).to.deep.include({
        id: "simulation-id",
        templateName: "📅 Mois classique",
        name: "Année sans voiture",
        salary: 2600,
        lines: [],
        exclusions: [],
      });
      expect(repository.save).to.have.been.calledOnceWithExactly(result);
    });

    it("should throw when the simulation does not exist", async function () {
      // given
      repository.findById.resolves(null);

      // when / then
      await expect(
        new UpdateOverviewSimulation(repository).execute({
          id: "unknown",
          ...content,
        })
      ).to.be.rejectedWith(OverviewSimulationNotFoundError);
      expect(repository.save).not.to.have.been.called;
    });
  });

  describe("RemoveOverviewSimulation", function () {
    it("should remove the simulation", async function () {
      // given
      repository.findById.withArgs("simulation-id").resolves(existing());

      // when
      await new RemoveOverviewSimulation(repository).execute({
        id: "simulation-id",
      });

      // then
      expect(repository.remove).to.have.been.calledOnceWithExactly(
        "simulation-id"
      );
    });

    it("should throw when the simulation does not exist", async function () {
      // given
      repository.findById.resolves(null);

      // when / then
      await expect(
        new RemoveOverviewSimulation(repository).execute({ id: "unknown" })
      ).to.be.rejectedWith(OverviewSimulationNotFoundError);
      expect(repository.remove).not.to.have.been.called;
    });
  });
});
