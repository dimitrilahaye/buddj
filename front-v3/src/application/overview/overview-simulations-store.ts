import { Store } from '../store.js';
import { copySimulationName } from '../../shared/overview-simulation-name.js';
import type { OverviewSimulation } from './overview-projection.js';
import type { OverviewSimulationView } from './overview-simulation-service.js';
import type {
  CreateOverviewSimulationUseCase,
  DeleteOverviewSimulationUseCase,
  LoadOverviewDraftUseCase,
  LoadOverviewSimulationsUseCase,
  UpdateOverviewSimulationUseCase,
} from './overview-simulation-use-cases.js';

export type OverviewSimulationsState = {
  /** null tant que rien n’est chargé */
  simulations: OverviewSimulationView[] | null;
  isLoading: boolean;
  loadErrorMessage: string | null;
  /** Nouvelle simulation pas encore enregistrée ; null tant qu’elle n’est pas chargée. */
  draft: OverviewSimulation | null;
  isDraftLoading: boolean;
  draftErrorMessage: string | null;
  /** Une écriture est en cours. */
  busy: boolean;
};

const DEFAULT_STATE: OverviewSimulationsState = {
  simulations: null,
  isLoading: false,
  loadErrorMessage: null,
  draft: null,
  isDraftLoading: false,
  draftErrorMessage: null,
  busy: false,
};

export type CreateOverviewSimulationAction = { simulation: OverviewSimulation };
export type UpdateOverviewSimulationAction = { id: string; simulation: OverviewSimulation };
export type DeleteOverviewSimulationAction = { id: string };
export type DuplicateOverviewSimulationAction = { id: string };

export type OverviewSimulationWriteAction = 'create' | 'update' | 'duplicate' | 'delete';
export type OverviewSimulationSaved = { action: OverviewSimulationWriteAction; simulation: OverviewSimulationView | null };
export type OverviewSimulationFailed = { action: OverviewSimulationWriteAction; message: string };

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Simulations de la vue d’ensemble : liste enregistrée, brouillon d’une nouvelle simulation, écritures.
 * Un event d’état, `overviewSimulationsStateUpdated`, plus `overviewSimulationSaved` / `overviewSimulationFailed`.
 */
export class OverviewSimulationsStore extends Store<OverviewSimulationsState> {
  private readonly _load: LoadOverviewSimulationsUseCase;
  private readonly _loadDraft: LoadOverviewDraftUseCase;
  private readonly _create: CreateOverviewSimulationUseCase;
  private readonly _update: UpdateOverviewSimulationUseCase;
  private readonly _delete: DeleteOverviewSimulationUseCase;

  constructor({
    loadOverviewSimulations,
    loadOverviewDraft,
    createOverviewSimulation,
    updateOverviewSimulation,
    deleteOverviewSimulation,
  }: {
    loadOverviewSimulations: LoadOverviewSimulationsUseCase;
    loadOverviewDraft: LoadOverviewDraftUseCase;
    createOverviewSimulation: CreateOverviewSimulationUseCase;
    updateOverviewSimulation: UpdateOverviewSimulationUseCase;
    deleteOverviewSimulation: DeleteOverviewSimulationUseCase;
  }) {
    super(DEFAULT_STATE);
    this._load = loadOverviewSimulations;
    this._loadDraft = loadOverviewDraft;
    this._create = createOverviewSimulation;
    this._update = updateOverviewSimulation;
    this._delete = deleteOverviewSimulation;

    this.addEventListener('loadOverviewSimulations', () => void this.handleLoad());
    this.addEventListener('loadOverviewDraft', () => void this.handleLoadDraft());
    this.addEventListener('createOverviewSimulation', (e: Event) => {
      const d = (e as CustomEvent<CreateOverviewSimulationAction>).detail;
      if (d) void this.handleCreate(d);
    });
    this.addEventListener('updateOverviewSimulation', (e: Event) => {
      const d = (e as CustomEvent<UpdateOverviewSimulationAction>).detail;
      if (d) void this.handleUpdate(d);
    });
    this.addEventListener('duplicateOverviewSimulation', (e: Event) => {
      const d = (e as CustomEvent<DuplicateOverviewSimulationAction>).detail;
      if (d) void this.handleDuplicate(d);
    });
    this.addEventListener('deleteOverviewSimulation', (e: Event) => {
      const d = (e as CustomEvent<DeleteOverviewSimulationAction>).detail;
      if (d) void this.handleDelete(d);
    });
  }

  getSimulationById(id: string): OverviewSimulationView | null {
    return this.state.simulations?.find((s) => s.id === id) ?? null;
  }

  private _notify(): void {
    this.emitStateChange('overviewSimulationsStateUpdated');
  }

  private async handleLoad(): Promise<void> {
    if (this.state.isLoading) return;
    this.setState({ isLoading: true, loadErrorMessage: null });
    this._notify();
    try {
      this.setState({ simulations: await this._load(), isLoading: false });
    } catch (err) {
      this.setState({ isLoading: false, loadErrorMessage: messageOf(err) });
    }
    this._notify();
  }

  /** Toujours une copie fraîche : le template et les annuels ont pu changer depuis le dernier brouillon. */
  private async handleLoadDraft(): Promise<void> {
    this.setState({ draft: null, isDraftLoading: true, draftErrorMessage: null });
    this._notify();
    try {
      this.setState({ draft: await this._loadDraft(), isDraftLoading: false });
    } catch (err) {
      this.setState({ isDraftLoading: false, draftErrorMessage: messageOf(err) });
    }
    this._notify();
  }

  private async handleWrite({
    action,
    run,
  }: {
    action: OverviewSimulationWriteAction;
    run: () => Promise<{ simulations: OverviewSimulationView[]; simulation: OverviewSimulationView | null }>;
  }): Promise<void> {
    if (this.state.busy) return;
    this.setState({ busy: true });
    this._notify();
    try {
      const { simulations, simulation } = await run();
      this.setState({ simulations, busy: false });
      this._notify();
      this.emitStateChange<OverviewSimulationSaved>('overviewSimulationSaved', { action, simulation });
    } catch (err) {
      this.setState({ busy: false });
      this._notify();
      this.emitStateChange<OverviewSimulationFailed>('overviewSimulationFailed', { action, message: messageOf(err) });
    }
  }

  private handleCreate({ simulation }: CreateOverviewSimulationAction): Promise<void> {
    return this.handleWrite({
      action: 'create',
      run: async () => {
        const created = await this._create(simulation);
        return { simulations: [created, ...(this.state.simulations ?? [])], simulation: created };
      },
    });
  }

  private handleUpdate({ id, simulation }: UpdateOverviewSimulationAction): Promise<void> {
    return this.handleWrite({
      action: 'update',
      run: async () => {
        const updated = await this._update({ id, simulation });
        const simulations = (this.state.simulations ?? []).map((s) => (s.id === id ? updated : s));
        return { simulations, simulation: updated };
      },
    });
  }

  /** Nouvelle simulation au même contenu, nommée comme une copie de template. */
  private handleDuplicate({ id }: DuplicateOverviewSimulationAction): Promise<void> {
    return this.handleWrite({
      action: 'duplicate',
      run: async () => {
        const source = this.getSimulationById(id);
        if (!source) throw new Error("Aucune simulation trouvée pour l'id donné");
        const simulations = this.state.simulations ?? [];
        const { name, salary, templateName, lines, exclusions } = source;
        const copy = await this._create({
          name: copySimulationName({ sourceName: name, takenNames: simulations.map((s) => s.name) }),
          salary,
          templateName,
          lines,
          exclusions,
        });
        return { simulations: [copy, ...simulations], simulation: copy };
      },
    });
  }

  private handleDelete({ id }: DeleteOverviewSimulationAction): Promise<void> {
    return this.handleWrite({
      action: 'delete',
      run: async () => {
        await this._delete({ id });
        return { simulations: (this.state.simulations ?? []).filter((s) => s.id !== id), simulation: null };
      },
    });
  }
}
