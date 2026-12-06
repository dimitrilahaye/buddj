/**
 * Store des simulations de la vue d’ensemble, branché sur les services en mémoire.
 */
import { describe, expect, it } from 'vitest';
import { createOverviewSimulationServiceFromInMemory } from '../../src/adapters/overview-simulation-service-from-in-memory.js';
import { createTemplateServiceFromInMemory } from '../../src/adapters/template-service-from-in-memory.js';
import { createYearlyOutflowsServiceFromInMemory } from '../../src/adapters/yearly-outflows-service-from-in-memory.js';
import type { OverviewSimulation } from '../../src/application/overview/overview-projection.js';
import type { OverviewSimulationView } from '../../src/application/overview/overview-simulation-service.js';
import {
  createCreateOverviewSimulation,
  createDeleteOverviewSimulation,
  createLoadOverviewDraft,
  createLoadOverviewSimulations,
  createUpdateOverviewSimulation,
} from '../../src/application/overview/overview-simulation-use-cases.js';
import {
  OverviewSimulationsStore,
  type OverviewSimulationFailed,
  type OverviewSimulationSaved,
} from '../../src/application/overview/overview-simulations-store.js';
import { createEmptyYearlyOutflowsView } from '../../src/application/yearly-outflows/yearly-outflows-view.js';

function existing(): OverviewSimulationView {
  return { id: 'existing', name: 'Année tranquille', salary: 2000, templateName: 'Perso', lines: [], exclusions: [] };
}

function content(name: string): OverviewSimulation {
  return { name, salary: 2500, templateName: 'Perso', lines: [], exclusions: [] };
}

function setup({ failWith }: { failWith?: string } = {}) {
  const yearly = createEmptyYearlyOutflowsView();
  yearly.months[11]!.outflows.push({ id: 'poubelles', month: 12, label: '🗑 Poubelles', amount: 70 });
  const overviewSimulationService = createOverviewSimulationServiceFromInMemory({ simulations: [existing()], failWith });
  const store = new OverviewSimulationsStore({
    loadOverviewSimulations: createLoadOverviewSimulations({ overviewSimulationService }),
    loadOverviewDraft: createLoadOverviewDraft({
      templateService: createTemplateServiceFromInMemory({
        templates: [
          {
            id: 'tpl',
            name: 'Perso',
            isDefault: true,
            month: '2026-01-01T00:00:00.000Z',
            startingBalance: 0,
            outflows: [{ id: 'loyer', label: '🏠 Loyer', amount: 700, isChecked: false, pendingFrom: null }],
            budgets: [],
          },
        ],
      }),
      yearlyOutflowsService: createYearlyOutflowsServiceFromInMemory({ initial: yearly }),
    }),
    createOverviewSimulation: createCreateOverviewSimulation({ overviewSimulationService }),
    updateOverviewSimulation: createUpdateOverviewSimulation({ overviewSimulationService }),
    deleteOverviewSimulation: createDeleteOverviewSimulation({ overviewSimulationService }),
  });
  return { store, overviewSimulationService };
}

function nextEvent<T>(store: OverviewSimulationsStore, name: string): Promise<T> {
  return new Promise((resolve) => {
    store.addEventListener(name, (e) => resolve((e as CustomEvent<T>).detail), { once: true });
  });
}

async function loaded(store: OverviewSimulationsStore): Promise<void> {
  store.emitAction('loadOverviewSimulations');
  await expect.poll(() => store.getState().simulations).not.toBeNull();
}

describe('store des simulations de la vue d’ensemble', () => {
  it('charge les simulations enregistrées', async () => {
    const { store } = setup();
    await loaded(store);
    expect(store.getState().simulations!.map((s) => s.name)).toEqual(['Année tranquille']);
    expect(store.getSimulationById('existing')?.salary).toBe(2000);
  });

  it('prépare un brouillon depuis le template par défaut et les sorties annuelles', async () => {
    const { store } = setup();
    store.emitAction('loadOverviewDraft');
    expect(store.getState().isDraftLoading).toBe(true);
    await expect.poll(() => store.getState().draft).not.toBeNull();
    expect(store.getState().draft).toMatchObject({ name: '', templateName: 'Perso' });
    expect(store.getState().draft!.lines.map((l) => l.label)).toEqual(['🏠 Loyer', '🗑 Poubelles']);
  });

  it('ajoute une simulation créée en tête de liste', async () => {
    const { store } = setup();
    await loaded(store);
    const saved = nextEvent<OverviewSimulationSaved>(store, 'overviewSimulationSaved');
    store.emitAction('createOverviewSimulation', { simulation: content('Année avec voiture') });
    expect((await saved).simulation).toMatchObject({ id: 'simulation-1', name: 'Année avec voiture' });
    expect(store.getState().simulations!.map((s) => s.name)).toEqual(['Année avec voiture', 'Année tranquille']);
    expect(store.getState().busy).toBe(false);
  });

  it('remplace une simulation mise à jour', async () => {
    const { store, overviewSimulationService } = setup();
    await loaded(store);
    const saved = nextEvent<OverviewSimulationSaved>(store, 'overviewSimulationSaved');
    store.emitAction('updateOverviewSimulation', { id: 'existing', simulation: content('Année chargée') });
    expect((await saved).action).toBe('update');
    expect(store.getSimulationById('existing')).toMatchObject({ name: 'Année chargée', salary: 2500 });
    expect(overviewSimulationService.saved()[0]!.name).toBe('Année chargée');
  });

  it('duplique une simulation avec tout son contenu, sous un nom de copie libre', async () => {
    const { store, overviewSimulationService } = setup();
    await loaded(store);
    let saved = nextEvent<OverviewSimulationSaved>(store, 'overviewSimulationSaved');
    store.emitAction('duplicateOverviewSimulation', { id: 'existing' });
    expect((await saved).simulation).toMatchObject({
      id: 'simulation-1',
      name: 'Année tranquille (copie)',
      salary: 2000,
      templateName: 'Perso',
    });
    saved = nextEvent<OverviewSimulationSaved>(store, 'overviewSimulationSaved');
    store.emitAction('duplicateOverviewSimulation', { id: 'existing' });
    expect((await saved).action).toBe('duplicate');
    expect(store.getState().simulations!.map((s) => s.name)).toEqual([
      'Année tranquille (copie 2)',
      'Année tranquille (copie)',
      'Année tranquille',
    ]);
    expect(overviewSimulationService.saved()).toHaveLength(3);
  });

  it('retire une simulation supprimée', async () => {
    const { store } = setup();
    await loaded(store);
    const saved = nextEvent<OverviewSimulationSaved>(store, 'overviewSimulationSaved');
    store.emitAction('deleteOverviewSimulation', { id: 'existing' });
    expect(await saved).toEqual({ action: 'delete', simulation: null });
    expect(store.getState().simulations).toEqual([]);
  });

  it('signale l’échec d’une écriture sans toucher à la liste', async () => {
    const { store } = setup({ failWith: 'Serveur indisponible' });
    await loaded(store);
    const failed = nextEvent<OverviewSimulationFailed>(store, 'overviewSimulationFailed');
    store.emitAction('createOverviewSimulation', { simulation: content('Année avec voiture') });
    expect(await failed).toEqual({ action: 'create', message: 'Serveur indisponible' });
    expect(store.getState().simulations!.map((s) => s.name)).toEqual(['Année tranquille']);
    expect(store.getState().busy).toBe(false);
  });
});
