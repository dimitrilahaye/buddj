/**
 * Nom d’une simulation de la vue d’ensemble : emoji en tête, comme les libellés de charges et budgets.
 */
import { splitLeadingEmoji } from './emoji-label.js';

export const DEFAULT_SIMULATION_ICON = '📊';

export function splitSimulationName(name: string): { icon: string; text: string } {
  return splitLeadingEmoji({ label: name, defaultIcon: DEFAULT_SIMULATION_ICON });
}

/** Sans texte, le nom reste vide : l’emoji seul ne suffit pas à nommer une simulation. */
export function composeSimulationName({ icon, text }: { icon: string; text: string }): string {
  const trimmed = text.trim();
  return trimmed ? `${icon || DEFAULT_SIMULATION_ICON} ${trimmed}` : '';
}
