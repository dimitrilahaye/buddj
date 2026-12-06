import { Store } from '../store.js';
import type { AddTemplateBudgetUseCase } from './add-template-budget.js';
import type { AddTemplateOutflowUseCase } from './add-template-outflow.js';
import type { DeleteTemplateBudgetUseCase } from './delete-template-budget.js';
import type { DeleteTemplateOutflowUseCase } from './delete-template-outflow.js';
import type { LoadTemplatesUseCase } from './load-templates.js';
import type { CreateTemplateUseCase } from './create-template.js';
import type { DuplicateTemplateUseCase } from './duplicate-template.js';
import type { DeleteTemplateUseCase } from './delete-template.js';
import type { TemplateView } from './template-view.js';
import type { UpdateTemplateUseCase } from './update-template.js';
import type { UpdateTemplateOutflowUseCase } from './update-template-outflow.js';
import type { UpdateTemplateBudgetUseCase } from './update-template-budget.js';

export type TemplatesState = {
  templates: TemplateView[];
  isLoading: boolean;
  loadErrorMessage: string | null;
  busyTemplateId: string | null;
};

const DEFAULT_STATE: TemplatesState = {
  templates: [],
  isLoading: false,
  loadErrorMessage: null,
  busyTemplateId: null,
};

export type LoadTemplatesActionDetail = Record<string, never>;
export type DuplicateTemplateActionDetail = { templateId: string };
export type DeleteTemplateActionDetail = { templateId: string };
export type UpdateTemplateActionDetail = { templateId: string; name: string; isDefault: boolean };
export type AddTemplateOutflowActionDetail = { templateId: string; label: string; amount: number };
export type DeleteTemplateOutflowActionDetail = { templateId: string; outflowId: string };
export type AddTemplateBudgetActionDetail = { templateId: string; name: string; initialBalance: number };
export type DeleteTemplateBudgetActionDetail = { templateId: string; budgetId: string };
export type UpdateTemplateOutflowActionDetail = {
  templateId: string;
  outflowId: string;
  label: string;
  amount: number;
};
export type UpdateTemplateBudgetActionDetail = {
  templateId: string;
  budgetId: string;
  name: string;
  initialBalance: number;
};

/**
 * Liste et mutations des templates mensuels (API /months/template, /monthly-templates/…).
 */
export class TemplatesStore extends Store<TemplatesState> {
  constructor({
    loadTemplates,
    createTemplate,
    duplicateTemplate,
    deleteTemplate,
    updateTemplate,
    addTemplateOutflow,
    deleteTemplateOutflow,
    addTemplateBudget,
    deleteTemplateBudget,
    updateTemplateOutflow,
    updateTemplateBudget,
  }: {
    loadTemplates: LoadTemplatesUseCase;
    createTemplate: CreateTemplateUseCase;
    duplicateTemplate: DuplicateTemplateUseCase;
    deleteTemplate: DeleteTemplateUseCase;
    updateTemplate: UpdateTemplateUseCase;
    addTemplateOutflow: AddTemplateOutflowUseCase;
    deleteTemplateOutflow: DeleteTemplateOutflowUseCase;
    addTemplateBudget: AddTemplateBudgetUseCase;
    deleteTemplateBudget: DeleteTemplateBudgetUseCase;
    updateTemplateOutflow: UpdateTemplateOutflowUseCase;
    updateTemplateBudget: UpdateTemplateBudgetUseCase;
  }) {
    super(DEFAULT_STATE);
    this._loadTemplates = loadTemplates;
    this._createTemplate = createTemplate;
    this._duplicateTemplate = duplicateTemplate;
    this._deleteTemplate = deleteTemplate;
    this._updateTemplate = updateTemplate;
    this._addTemplateOutflow = addTemplateOutflow;
    this._deleteTemplateOutflow = deleteTemplateOutflow;
    this._addTemplateBudget = addTemplateBudget;
    this._deleteTemplateBudget = deleteTemplateBudget;
    this._updateTemplateOutflow = updateTemplateOutflow;
    this._updateTemplateBudget = updateTemplateBudget;

    this.addEventListener('loadTemplates', () => void this.handleLoadTemplates());
    this.addEventListener('createTemplate', () => void this.handleCreateTemplate());
    this.addEventListener('duplicateTemplate', (e: Event) => {
      const d = (e as CustomEvent<DuplicateTemplateActionDetail>).detail;
      if (d?.templateId) void this.handleDuplicateTemplate(d);
    });
    this.addEventListener('deleteTemplate', (e: Event) => {
      const d = (e as CustomEvent<DeleteTemplateActionDetail>).detail;
      if (d?.templateId) void this.handleDeleteTemplate(d);
    });
    this.addEventListener('updateTemplate', (e: Event) => {
      const d = (e as CustomEvent<UpdateTemplateActionDetail>).detail;
      if (d?.templateId) void this.handleUpdateTemplate(d);
    });
    this.addEventListener('addTemplateOutflow', (e: Event) => {
      const d = (e as CustomEvent<AddTemplateOutflowActionDetail>).detail;
      if (d?.templateId && d.label?.trim() && d.amount !== undefined && d.amount > 0) void this.handleAddOutflow(d);
    });
    this.addEventListener('deleteTemplateOutflow', (e: Event) => {
      const d = (e as CustomEvent<DeleteTemplateOutflowActionDetail>).detail;
      if (d?.templateId && d.outflowId) void this.handleDeleteOutflow(d);
    });
    this.addEventListener('addTemplateBudget', (e: Event) => {
      const d = (e as CustomEvent<AddTemplateBudgetActionDetail>).detail;
      if (d?.templateId && d.name?.trim() && d.initialBalance !== undefined && d.initialBalance > 0) {
        void this.handleAddBudget(d);
      }
    });
    this.addEventListener('deleteTemplateBudget', (e: Event) => {
      const d = (e as CustomEvent<DeleteTemplateBudgetActionDetail>).detail;
      if (d?.templateId && d.budgetId) void this.handleDeleteBudget(d);
    });
    this.addEventListener('updateTemplateOutflow', (e: Event) => {
      const d = (e as CustomEvent<UpdateTemplateOutflowActionDetail>).detail;
      if (d?.templateId && d.outflowId && d.label?.trim() && d.amount > 0) void this.handleUpdateOutflow(d);
    });
    this.addEventListener('updateTemplateBudget', (e: Event) => {
      const d = (e as CustomEvent<UpdateTemplateBudgetActionDetail>).detail;
      if (d?.templateId && d.budgetId && d.name?.trim() && d.initialBalance > 0) void this.handleUpdateBudget(d);
    });
  }

  private _loadTemplates: LoadTemplatesUseCase;
  private _createTemplate: CreateTemplateUseCase;
  private _duplicateTemplate: DuplicateTemplateUseCase;
  private _deleteTemplate: DeleteTemplateUseCase;
  private _isCreating = false;
  private _updateTemplate: UpdateTemplateUseCase;
  private _addTemplateOutflow: AddTemplateOutflowUseCase;
  private _deleteTemplateOutflow: DeleteTemplateOutflowUseCase;
  private _addTemplateBudget: AddTemplateBudgetUseCase;
  private _deleteTemplateBudget: DeleteTemplateBudgetUseCase;
  private _updateTemplateOutflow: UpdateTemplateOutflowUseCase;
  private _updateTemplateBudget: UpdateTemplateBudgetUseCase;

  private _replaceTemplateInList(updated: TemplateView): void {
    const { templates } = this.getState();
    const idx = templates.findIndex((t) => t.id === updated.id);
    if (idx < 0) return;
    let next = templates.map((t, i) => (i === idx ? updated : t));
    if (updated.isDefault) {
      next = next.map((t) => ({ ...t, isDefault: t.id === updated.id }));
    }
    this.setState({ templates: next });
    this.emitStateChange('templatesStateUpdated');
  }

  private async handleLoadTemplates(): Promise<void> {
    if (this.getState().isLoading) return;
    this.setState({ isLoading: true, loadErrorMessage: null });
    this.emitStateChange('templatesLoading');
    this.emitStateChange('templatesStateUpdated');
    try {
      const templates = await this._loadTemplates();
      this.setState({ templates, isLoading: false, loadErrorMessage: null });
      this.emitStateChange('templatesLoaded');
      this.emitStateChange('templatesStateUpdated');
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.setState({ isLoading: false, loadErrorMessage: message });
      this.emitStateChange('templatesLoadFailed', { message });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  /** Signale qu’il n’y a plus de template par défaut alors qu’il y en avait un. */
  private _emitDefaultClearedIfNeeded(wasDefault: boolean): void {
    if (!wasDefault) return;
    if (this.getState().templates.some((t) => t.isDefault)) return;
    this.emitStateChange('defaultTemplateCleared');
  }

  private async handleCreateTemplate(): Promise<void> {
    if (this._isCreating) return;
    this._isCreating = true;
    this.emitStateChange('templateCreateLoading');
    try {
      const created = await this._createTemplate();
      this.setState({ templates: [...this.getState().templates, created] });
      this.emitStateChange('templateCreateLoaded', { templateId: created.id });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateCreateFailed', { message });
    } finally {
      this._isCreating = false;
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleDuplicateTemplate({ templateId }: DuplicateTemplateActionDetail): Promise<void> {
    if (this.getState().busyTemplateId) return;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateDuplicateLoading', { templateId });
    try {
      const copy = await this._duplicateTemplate({ templateId });
      this.setState({ templates: [...this.getState().templates, copy] });
      this.emitStateChange('templateDuplicateLoaded', { templateId: copy.id, sourceTemplateId: templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateDuplicateFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleDeleteTemplate({ templateId }: DeleteTemplateActionDetail): Promise<void> {
    if (this.getState().busyTemplateId) return;
    const wasDefault = this.getTemplateById(templateId)?.isDefault ?? false;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateDeleteLoading', { templateId });
    try {
      const remaining = await this._deleteTemplate({ templateId });
      this.setState({ templates: remaining });
      // Avant templateDeleteLoaded : l’écran qui écoute quitte souvent la page à ce moment-là.
      this._emitDefaultClearedIfNeeded(wasDefault);
      this.emitStateChange('templateDeleteLoaded', { templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateDeleteFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleUpdateTemplate(detail: UpdateTemplateActionDetail): Promise<void> {
    const { templateId } = detail;
    if (this.getState().busyTemplateId) return;
    const wasDefault = this.getTemplateById(templateId)?.isDefault ?? false;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateUpdateLoading', { templateId });
    try {
      const updated = await this._updateTemplate(detail);
      this._replaceTemplateInList(updated);
      this.emitStateChange('templateUpdateLoaded', { templateId });
      this._emitDefaultClearedIfNeeded(wasDefault);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateUpdateFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleAddOutflow(detail: AddTemplateOutflowActionDetail): Promise<void> {
    const { templateId } = detail;
    if (this.getState().busyTemplateId) return;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateOutflowAddLoading', { templateId });
    try {
      const updated = await this._addTemplateOutflow(detail);
      this._replaceTemplateInList(updated);
      this.emitStateChange('templateOutflowAddLoaded', { templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateOutflowAddFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleDeleteOutflow(detail: DeleteTemplateOutflowActionDetail): Promise<void> {
    const { templateId } = detail;
    if (this.getState().busyTemplateId) return;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateOutflowDeleteLoading', { templateId });
    try {
      const updated = await this._deleteTemplateOutflow(detail);
      this._replaceTemplateInList(updated);
      this.emitStateChange('templateOutflowDeleteLoaded', { templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateOutflowDeleteFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleAddBudget(detail: AddTemplateBudgetActionDetail): Promise<void> {
    const { templateId } = detail;
    if (this.getState().busyTemplateId) return;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateBudgetAddLoading', { templateId });
    try {
      const updated = await this._addTemplateBudget(detail);
      this._replaceTemplateInList(updated);
      this.emitStateChange('templateBudgetAddLoaded', { templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateBudgetAddFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleDeleteBudget(detail: DeleteTemplateBudgetActionDetail): Promise<void> {
    const { templateId } = detail;
    if (this.getState().busyTemplateId) return;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateBudgetDeleteLoading', { templateId });
    try {
      const updated = await this._deleteTemplateBudget(detail);
      this._replaceTemplateInList(updated);
      this.emitStateChange('templateBudgetDeleteLoaded', { templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateBudgetDeleteFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleUpdateOutflow(detail: UpdateTemplateOutflowActionDetail): Promise<void> {
    const { templateId } = detail;
    if (this.getState().busyTemplateId) return;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateOutflowUpdateLoading', { templateId });
    try {
      const updated = await this._updateTemplateOutflow({ ...detail, label: detail.label.trim() });
      this._replaceTemplateInList(updated);
      this.emitStateChange('templateOutflowUpdateLoaded', { templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateOutflowUpdateFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  private async handleUpdateBudget(detail: UpdateTemplateBudgetActionDetail): Promise<void> {
    const { templateId } = detail;
    if (this.getState().busyTemplateId) return;
    this.setState({ busyTemplateId: templateId });
    this.emitStateChange('templateBudgetUpdateLoading', { templateId });
    try {
      const updated = await this._updateTemplateBudget({ ...detail, name: detail.name.trim() });
      this._replaceTemplateInList(updated);
      this.emitStateChange('templateBudgetUpdateLoaded', { templateId });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitStateChange('templateBudgetUpdateFailed', { message });
    } finally {
      this.setState({ busyTemplateId: null });
      this.emitStateChange('templatesStateUpdated');
    }
  }

  getTemplateById(id: string): TemplateView | undefined {
    return this.getState().templates.find((t) => t.id === id);
  }
}
