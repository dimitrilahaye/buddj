import OverviewSimulation, {
  OverviewSimulationExclusion,
  OverviewSimulationLine,
} from "../../../core/models/overview-simulation/OverviewSimulation.js";

interface OverviewSimulationDto {
  id: string;
  name: string;
  salary: number;
  templateName: string | null;
  lines: OverviewSimulationLine[];
  exclusions: OverviewSimulationExclusion[];
}

export type OverviewSimulationDtoBuilder = (
  model: OverviewSimulation
) => OverviewSimulationDto;

export default function overviewSimulationDto(
  model: OverviewSimulation
): OverviewSimulationDto {
  return {
    id: model.id,
    name: model.name,
    salary: model.salary,
    templateName: model.templateName,
    lines: model.lines,
    exclusions: model.exclusions,
  };
}
