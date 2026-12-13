export type CheckOrderEntry = {
  checked: boolean;
  /** Date de coche ISO, null si inconnue (coche antérieure à son suivi). */
  checkedAt: string | null;
  label: string;
};

/** Lit l'entrée de tri d'une ligne du DOM : `checked-at` porte la date de coche, `labelAttribute` le libellé. */
function checkOrderEntryOf(
  el: Element,
  { isChecked, labelAttribute }: { isChecked: (el: Element) => boolean; labelAttribute: string },
): CheckOrderEntry {
  return {
    checked: isChecked(el),
    checkedAt: el.getAttribute('checked-at'),
    label: el.getAttribute(labelAttribute) ?? '',
  };
}

const compareLabels = (a: CheckOrderEntry, b: CheckOrderEntry): number =>
  a.label.localeCompare(b.label, undefined, { sensitivity: 'base' });

/**
 * Non cochés d'abord, par ordre alphabétique ; puis cochés, du plus récemment coché au plus ancien,
 * pour retrouver vite une coche faite par erreur. Les cochés sans date ferment la liste, par ordre alphabétique.
 */
export function compareByCheckOrder(a: CheckOrderEntry, b: CheckOrderEntry): number {
  if (a.checked !== b.checked) return a.checked ? 1 : -1;
  if (!a.checked) return compareLabels(a, b);
  if (a.checkedAt !== b.checkedAt) {
    if (a.checkedAt === null) return 1;
    if (b.checkedAt === null) return -1;
    return Date.parse(b.checkedAt) - Date.parse(a.checkedAt);
  }
  return compareLabels(a, b);
}

/** Trie sur place des lignes du DOM selon `compareByCheckOrder`. */
export function sortByCheckOrder<T extends Element>(
  items: T[],
  options: { isChecked: (el: Element) => boolean; labelAttribute: string },
): T[] {
  return items.sort((a, b) => compareByCheckOrder(checkOrderEntryOf(a, options), checkOrderEntryOf(b, options)));
}
