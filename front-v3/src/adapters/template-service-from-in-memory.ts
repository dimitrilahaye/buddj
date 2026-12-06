import type {
  DefaultNewMonthBundle,
  PendingDebitsForNewMonth,
} from '../application/new-month/default-new-month-bundle.js';
import { emptyPendingDebits } from '../application/new-month/default-new-month-bundle.js';
import type { TemplateService } from '../application/template/template-service.js';
import type { TemplateView } from '../application/template/template-view.js';

const NEW_TEMPLATE_NAME = 'Nouveau template';

/** Même règle que l’API : premier nom libre, sans tenir compte de la casse. */
function nextFreeName(candidate: (index: number) => string, taken: string[]): string {
  const normalized = new Set(taken.map((n) => n.trim().toLocaleLowerCase('fr')));
  let index = 1;
  while (normalized.has(candidate(index).trim().toLocaleLowerCase('fr'))) index += 1;
  return candidate(index);
}

function deepClone<T>(x: T): T {
  return JSON.parse(JSON.stringify(x)) as T;
}

/**
 * État mutable en closure pour les tests.
 */
export function createTemplateServiceFromInMemory({
  templates: initialTemplates,
  defaultForNewMonth,
  pendingDebits = emptyPendingDebits(),
  delayMs = 0,
}: {
  templates: TemplateView[];
  /** Charges et budgets reportés renvoyés par getPendingDebits. */
  pendingDebits?: PendingDebitsForNewMonth;
  /** Si absent : premier template `isDefault`, sinon premier de la liste, avec pending vides. */
  defaultForNewMonth?: DefaultNewMonthBundle;
  delayMs?: number;
}): TemplateService {
  const templates = deepClone(initialTemplates);
  const defaultBundle: DefaultNewMonthBundle =
    defaultForNewMonth ??
    (() => {
      const def = templates.find((t) => t.isDefault) ?? templates[0];
      if (!def) return { template: null, pendingDebits: emptyPendingDebits() };
      return { template: deepClone(def), pendingDebits: emptyPendingDebits() };
    })();

  async function tick(): Promise<void> {
    if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
  }

  return {
    async getDefaultForNewMonth() {
      await tick();
      return deepClone(defaultBundle);
    },

    async getPendingDebits() {
      await tick();
      return deepClone(pendingDebits);
    },

    async getAllTemplates() {
      await tick();
      return deepClone(templates);
    },

    async createTemplate() {
      await tick();
      const created: TemplateView = {
        id: crypto.randomUUID(),
        name: nextFreeName(
          (i) => (i === 1 ? NEW_TEMPLATE_NAME : `${NEW_TEMPLATE_NAME} ${i}`),
          templates.map((t) => t.name),
        ),
        isDefault: false,
        month: new Date().toISOString(),
        startingBalance: 0,
        outflows: [],
        budgets: [],
      };
      templates.push(created);
      return deepClone(created);
    },

    async duplicateTemplate({ templateId }) {
      await tick();
      const source = templates.find((t) => t.id === templateId);
      if (!source) throw new Error(`Template introuvable : ${templateId}`);
      const copy: TemplateView = {
        ...deepClone(source),
        id: crypto.randomUUID(),
        name: nextFreeName(
          (i) => (i === 1 ? `${source.name} (copie)` : `${source.name} (copie ${i})`),
          templates.map((t) => t.name),
        ),
        isDefault: false,
        outflows: source.outflows.map((o) => ({ ...o, id: crypto.randomUUID() })),
        budgets: source.budgets.map((b) => ({ ...b, id: crypto.randomUUID() })),
      };
      templates.push(copy);
      return deepClone(copy);
    },

    async deleteTemplate({ templateId }) {
      await tick();
      const idx = templates.findIndex((t) => t.id === templateId);
      if (idx < 0) throw new Error(`Template introuvable : ${templateId}`);
      templates.splice(idx, 1);
      return deepClone(templates);
    },

    async updateTemplate({ templateId, name, isDefault }) {
      await tick();
      const idx = templates.findIndex((t) => t.id === templateId);
      if (idx < 0) throw new Error(`Template introuvable : ${templateId}`);
      const t = templates[idx]!;
      t.name = name;
      if (isDefault) {
        templates.forEach((x) => {
          x.isDefault = x.id === templateId;
        });
      } else {
        t.isDefault = false;
      }
      return deepClone(t);
    },

    async addTemplateOutflow({ templateId, label, amount }) {
      await tick();
      const t = templates.find((x) => x.id === templateId);
      if (!t) throw new Error(`Template introuvable : ${templateId}`);
      const id = crypto.randomUUID();
      t.outflows = [...t.outflows, { id, label, amount, isChecked: false, pendingFrom: null }];
      return deepClone(t);
    },

    async deleteTemplateOutflow({ templateId, outflowId }) {
      await tick();
      const t = templates.find((x) => x.id === templateId);
      if (!t) throw new Error(`Template introuvable : ${templateId}`);
      const next = t.outflows.filter((o) => o.id !== outflowId);
      if (next.length === t.outflows.length) throw new Error(`Charge introuvable : ${outflowId}`);
      t.outflows = next;
      return deepClone(t);
    },

    async addTemplateBudget({ templateId, name, initialBalance }) {
      await tick();
      const t = templates.find((x) => x.id === templateId);
      if (!t) throw new Error(`Template introuvable : ${templateId}`);
      const id = crypto.randomUUID();
      t.budgets = [...t.budgets, { id, name, initialBalance, pendingFrom: null }];
      return deepClone(t);
    },

    async updateTemplateOutflow({ templateId, outflowId, label, amount }) {
      await tick();
      const t = templates.find((x) => x.id === templateId);
      if (!t) throw new Error(`Template introuvable : ${templateId}`);
      const outflow = t.outflows.find((o) => o.id === outflowId);
      if (!outflow) throw new Error(`Charge introuvable : ${outflowId}`);
      outflow.label = label;
      outflow.amount = amount;
      return deepClone(t);
    },

    async updateTemplateBudget({ templateId, budgetId, name, initialBalance }) {
      await tick();
      const t = templates.find((x) => x.id === templateId);
      if (!t) throw new Error(`Template introuvable : ${templateId}`);
      const budget = t.budgets.find((b) => b.id === budgetId);
      if (!budget) throw new Error(`Budget introuvable : ${budgetId}`);
      budget.name = name;
      budget.initialBalance = initialBalance;
      return deepClone(t);
    },

    async deleteTemplateBudget({ templateId, budgetId }) {
      await tick();
      const t = templates.find((x) => x.id === templateId);
      if (!t) throw new Error(`Template introuvable : ${templateId}`);
      const next = t.budgets.filter((b) => b.id !== budgetId);
      if (next.length === t.budgets.length) throw new Error(`Budget introuvable : ${budgetId}`);
      t.budgets = next;
      return deepClone(t);
    },
  };
}
