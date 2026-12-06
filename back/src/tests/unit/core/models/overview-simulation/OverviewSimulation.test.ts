import expect from "../../../../test-helpers.js";
import OverviewSimulation from "../../../../../core/models/overview-simulation/OverviewSimulation.js";
import { OverviewSimulationNameCanNotBeEmptyError } from "../../../../../core/errors/OverviewSimulationErrors.js";

const line = {
  id: "line-id",
  kind: "charge" as const,
  origin: "template" as const,
  label: "🏠 Loyer",
  amount: 800,
  months: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  monthAmounts: [{ month: 8, amount: 850 }],
};

function simulation() {
  return new OverviewSimulation({
    id: "simulation-id",
    templateName: "📅 Mois classique",
    name: "Année avec voiture",
    salary: 2500,
    lines: [line],
    exclusions: [{ lineId: "line-id", month: 3 }],
  });
}

describe("Unit | Core | Models | OverviewSimulation", function () {
  it("should trim the name", function () {
    // when
    const created = new OverviewSimulation({
      id: "simulation-id",
      templateName: null,
      name: "  Année avec voiture  ",
      salary: 0,
      lines: [],
      exclusions: [],
    });

    // then
    expect(created.name).to.equal("Année avec voiture");
  });

  it("should refuse an empty name", function () {
    // when / then
    expect(
      () =>
        new OverviewSimulation({
          id: "simulation-id",
          templateName: null,
          name: "   ",
          salary: 0,
          lines: [],
          exclusions: [],
        })
    ).to.throw(OverviewSimulationNameCanNotBeEmptyError);
  });

  it("should replace the content and keep the template name on update", function () {
    // given
    const updated = simulation();

    // when
    updated.update({
      name: "Année sans voiture",
      salary: 2600,
      lines: [],
      exclusions: [],
    });

    // then
    expect(updated).to.deep.include({
      id: "simulation-id",
      templateName: "📅 Mois classique",
      name: "Année sans voiture",
      salary: 2600,
      lines: [],
      exclusions: [],
    });
  });

  it("should refuse an empty name on update", function () {
    // given
    const updated = simulation();

    // when / then
    expect(() =>
      updated.update({ name: "", salary: 0, lines: [], exclusions: [] })
    ).to.throw(OverviewSimulationNameCanNotBeEmptyError);
    expect(updated.name).to.equal("Année avec voiture");
  });
});
