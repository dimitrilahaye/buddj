import { splitLeadingEmoji } from '../../shared/emoji-label.js';
import type { TemplateView } from './template-view.js';

/** Nom sans l’émoji de tête : c’est lui qui compte pour l’ordre alphabétique. */
function sortKey(template: TemplateView): string {
  return splitLeadingEmoji({ label: template.name, defaultIcon: '' }).text;
}

/** Ordre alphabétique (français, sans tenir compte de la casse ni des accents). */
export function sortTemplatesByName(templates: TemplateView[]): TemplateView[] {
  return [...templates].sort((a, b) => sortKey(a).localeCompare(sortKey(b), 'fr', { sensitivity: 'base' }));
}

/** Template proposé par défaut : le template par défaut, sinon le premier par ordre alphabétique. */
export function pickInitialTemplate(templates: TemplateView[]): TemplateView | null {
  return templates.find((t) => t.isDefault) ?? sortTemplatesByName(templates)[0] ?? null;
}
