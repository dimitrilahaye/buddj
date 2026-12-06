/**
 * Modales partagées par la liste et le détail des templates.
 */
import type { TemplateView } from '../application/template/template-view.js';
import type { BuddjConfirmModalElement } from '../components/molecules/buddj-confirm-modal.js';

function confirmModal(): BuddjConfirmModalElement | null {
  return document.getElementById('delete-confirm-modal') as BuddjConfirmModalElement | null;
}

/** Demande confirmation avant de supprimer un template, en comptant ses lignes. */
export function confirmTemplateDeletion({
  template,
  onConfirm,
}: {
  template: TemplateView;
  onConfirm: () => void;
}): void {
  const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;
  const lines = [
    template.outflows.length > 0 ? plural(template.outflows.length, 'charge') : '',
    template.budgets.length > 0 ? plural(template.budgets.length, 'budget') : '',
  ].filter(Boolean);
  const description =
    lines.length > 0
      ? `Il contient ${lines.join(' et ')}, supprimés avec lui. Les mois déjà créés ne changent pas.`
      : 'Il ne contient aucune charge ni aucun budget. Les mois déjà créés ne changent pas.';
  confirmModal()?.show({
    title: `Supprimer le template « ${template.name} » ?`,
    description,
    confirmLabel: 'Supprimer',
    onConfirm,
    onCancel: () => {},
  });
}

/**
 * Signale qu’aucun template n’est plus défini par défaut. Sans `onShowTemplates` (on est déjà sur la liste),
 * la modale n’a qu’un bouton pour la fermer.
 */
export function showNoDefaultTemplateModal({ onShowTemplates }: { onShowTemplates?: () => void } = {}): void {
  confirmModal()?.show({
    title: 'Tu n’as plus de template par défaut',
    description:
      'À la création d’un mois, le premier template par ordre alphabétique sera présélectionné. Tu peux en définir un autre par défaut quand tu veux.',
    cancelLabel: 'Fermer',
    confirmLabel: onShowTemplates ? 'Voir les templates' : 'Compris',
    hideCancel: !onShowTemplates,
    onConfirm: onShowTemplates ?? (() => {}),
    onCancel: () => {},
  });
}
