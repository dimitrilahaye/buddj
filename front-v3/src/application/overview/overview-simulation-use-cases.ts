import type { TemplateService } from '../template/template-service.js';
import type { YearlyOutflowsService } from '../yearly-outflows/yearly-outflows-service.js';
import { createOverviewDraft, type OverviewSimulation } from './overview-projection.js';
import type { OverviewSimulationService, OverviewSimulationView } from './overview-simulation-service.js';

export type LoadOverviewSimulationsUseCase = () => Promise<OverviewSimulationView[]>;
export type LoadOverviewDraftUseCase = () => Promise<OverviewSimulation>;
export type CreateOverviewSimulationUseCase = (simulation: OverviewSimulation) => Promise<OverviewSimulationView>;
export type UpdateOverviewSimulationUseCase = (input: {
  id: string;
  simulation: OverviewSimulation;
}) => Promise<OverviewSimulationView>;
export type DeleteOverviewSimulationUseCase = (input: { id: string }) => Promise<void>;

export function createLoadOverviewSimulations({
  overviewSimulationService,
}: {
  overviewSimulationService: OverviewSimulationService;
}): LoadOverviewSimulationsUseCase {
  return () => overviewSimulationService.getAll();
}

/** Nouvelle simulation : copie du template par défaut et des sorties annuelles du moment. */
export function createLoadOverviewDraft({
  templateService,
  yearlyOutflowsService,
}: {
  templateService: TemplateService;
  yearlyOutflowsService: YearlyOutflowsService;
}): LoadOverviewDraftUseCase {
  return async () => {
    const [templates, yearly] = await Promise.all([templateService.getAllTemplates(), yearlyOutflowsService.getAll()]);
    return createOverviewDraft({ template: templates.find((t) => t.isDefault) ?? null, yearly });
  };
}

export function createCreateOverviewSimulation({
  overviewSimulationService,
}: {
  overviewSimulationService: OverviewSimulationService;
}): CreateOverviewSimulationUseCase {
  return (simulation) => overviewSimulationService.create(simulation);
}

export function createUpdateOverviewSimulation({
  overviewSimulationService,
}: {
  overviewSimulationService: OverviewSimulationService;
}): UpdateOverviewSimulationUseCase {
  return (input) => overviewSimulationService.update(input);
}

export function createDeleteOverviewSimulation({
  overviewSimulationService,
}: {
  overviewSimulationService: OverviewSimulationService;
}): DeleteOverviewSimulationUseCase {
  return (input) => overviewSimulationService.remove(input);
}
