/**
 * Affichage d’un jour calendaire (YYYY-MM-DD), ex. « lun. 1 déc. 2026 ».
 */
const dayFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatDay(day: string): string {
  return dayFormatter.format(new Date(`${day}T00:00:00Z`));
}
