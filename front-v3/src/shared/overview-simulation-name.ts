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

function isSameName(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase('fr') === b.trim().toLocaleLowerCase('fr');
}

/** Nom d’une copie, comme pour les templates : « X (copie) », puis « X (copie 2) »… si déjà pris. */
export function copySimulationName({ sourceName, takenNames }: { sourceName: string; takenNames: readonly string[] }): string {
  const isTaken = (candidate: string) => takenNames.some((name) => isSameName(name, candidate));
  const base = sourceName.trim();
  if (!isTaken(`${base} (copie)`)) return `${base} (copie)`;
  let index = 2;
  while (isTaken(`${base} (copie ${index})`)) index += 1;
  return `${base} (copie ${index})`;
}
