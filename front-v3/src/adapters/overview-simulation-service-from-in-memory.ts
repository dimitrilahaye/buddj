import type { OverviewSimulation } from '../application/overview/overview-projection.js';
import type {
  OverviewSimulationService,
  OverviewSimulationView,
} from '../application/overview/overview-simulation-service.js';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Service en mémoire pour les tests : reproduit le back (nom obligatoire et rogné, plus récente en premier,
 * nom du template figé) et garde la trace des écritures.
 */
export function createOverviewSimulationServiceFromInMemory({
  simulations = [],
  failWith,
}: {
  simulations?: OverviewSimulationView[];
  /** Fait échouer toutes les écritures */
  failWith?: string;
} = {}): OverviewSimulationService & { saved: () => OverviewSimulationView[] } {
  let store = clone(simulations);
  let nextId = 1;

  function checked(simulation: OverviewSimulation): OverviewSimulation {
    if (failWith) throw new Error(failWith);
    const name = simulation.name.trim();
    if (!name) throw new Error('Le nom de la simulation ne peut pas être vide');
    return { ...clone(simulation), name };
  }

  return {
    saved: () => clone(store),
    async getAll() {
      return clone(store);
    },
    async create(simulation) {
      const created = { id: `simulation-${nextId++}`, ...checked(simulation) };
      store = [created, ...store];
      return clone(created);
    },
    async update({ id, simulation }) {
      const existing = store.find((s) => s.id === id);
      if (!existing) throw new Error("Aucune simulation trouvée pour l'id donné");
      const updated = { ...checked(simulation), id, templateName: existing.templateName };
      store = store.map((s) => (s.id === id ? updated : s));
      return clone(updated);
    },
    async remove({ id }) {
      if (failWith) throw new Error(failWith);
      if (!store.some((s) => s.id === id)) throw new Error("Aucune simulation trouvée pour l'id donné");
      store = store.filter((s) => s.id !== id);
    },
  };
}
