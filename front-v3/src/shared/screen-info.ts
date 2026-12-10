/**
 * Explications des écrans, affichées dans le drawer ouvert par le bouton « i » à côté de leur titre.
 */
export type ScreenInfoTopic =
  | 'budgets'
  | 'recurring'
  | 'archived'
  | 'new-month'
  | 'templates'
  | 'template-detail'
  | 'annual-outflows'
  | 'savings'
  | 'reimbursements'
  | 'savings-accounts'
  | 'savings-tracker'
  | 'spending-tracker'
  | 'overview-simulations'
  | 'overview';

export type ScreenInfo = { title: string; paragraphs: string[] };

export const SCREEN_INFOS: Record<ScreenInfoTopic, ScreenInfo> = {
  budgets: {
    title: 'Mes budgets',
    paragraphs: [
      'Chaque budget est une enveloppe : tu pars d’un montant alloué et chaque dépense saisie le fait baisser.',
      'Coche une dépense quand elle passe en banque. Tant qu’elle ne l’est pas, elle reste en attente et pèse sur ton solde prévisionnel.',
      'Tu peux transférer de l’argent d’un budget à l’autre, ou vers le solde prévisionnel.',
    ],
  },
  recurring: {
    title: 'Charges récurrentes',
    paragraphs: [
      'Les charges du mois : loyer, box, abonnements… Coche chacune quand elle est prélevée.',
      'Celles qui ne sont pas cochées restent à prélever et sont déduites de ton solde prévisionnel.',
    ],
  },
  archived: {
    title: 'Mois archivés',
    paragraphs: ['Les mois que tu as archivés une fois bouclés. Tu peux les consulter, et les désarchiver si besoin.'],
  },
  'new-month': {
    title: 'Créer un nouveau mois',
    paragraphs: [
      'Choisis le mois, ton solde de départ et un template : ses charges et budgets remplissent le formulaire, et tu les ajustes pour ce mois-là.',
      'Buddj! ajoute les sorties annuelles qui tombent ce mois-ci et reporte ce qui n’a pas été coché le mois précédent.',
      'Chaque ligne peut être incluse ou exclue du solde prévisionnel.',
    ],
  },
  templates: {
    title: 'Gérer les templates',
    paragraphs: [
      'Un template regroupe des charges et des budgets qui reviennent chaque mois. À la création d’un mois, tu choisis un template et ses lignes remplissent le formulaire à ta place.',
      'Tu peux en garder plusieurs, par exemple un pour l’été et un pour l’hiver. Les sorties annuelles n’en font pas partie : elles ont leur propre écran.',
    ],
  },
  'template-detail': {
    title: 'Détail du template',
    paragraphs: [
      'Les charges et budgets de ce mois type, dans deux onglets, avec leur total.',
      'Modifier un template ne change pas les mois déjà créés.',
      'Active « Par défaut » pour qu’il soit présélectionné à la création d’un mois.',
    ],
  },
  'annual-outflows': {
    title: 'Sorties annuelles',
    paragraphs: [
      'Les grosses échéances de l’année (taxe foncière, assurance auto, cadeaux…), rangées dans leur mois.',
      'Le moment venu, elles s’ajoutent d’elles-mêmes au mois concerné, dans leur propre groupe.',
      'Le mode simulation exclut des lignes temporairement.',
    ],
  },
  savings: {
    title: 'Économies',
    paragraphs: [
      'Tes objectifs (vacances, vélo…) et ce qu’il reste à économiser pour chacun.',
      'Ajoute une somme, ou d’un coup tout ce qui reste, et reviens en arrière si besoin.',
      'Tu peux aussi injecter ton solde prévisionnel pour boucler un objectif.',
    ],
  },
  reimbursements: {
    title: 'Remboursements',
    paragraphs: [
      'Ce que tu dois remettre sur ton épargne après une avance.',
      'Ça marche comme les économies : chaque remboursement affiche ce qu’il reste à rembourser.',
    ],
  },
  'savings-accounts': {
    title: 'Épargnes',
    paragraphs: [
      'Tes comptes d’épargne (livret, compte joint, épargne de précaution), chacun avec son solde et son historique d’ajouts et de retraits, jour par jour.',
    ],
  },
  'savings-tracker': {
    title: 'Suivi des épargnes',
    paragraphs: [
      'La courbe du solde de chaque compte d’épargne sur la période de ton choix, avec ce qui a été ajouté, retiré, le net et le solde de fin de période.',
    ],
  },
  'spending-tracker': {
    title: 'Suivi des dépenses',
    paragraphs: [
      'Le journal de tout ce qui sort : chaque dépense et charge ajoutée à un mois s’y inscrit, même si le mois est supprimé ensuite.',
      'Filtre par période et par type, puis lis les totaux, les moyennes, la courbe cumulée et le camembert par catégorie (déduite de l’emoji).',
    ],
  },
  'overview-simulations': {
    title: 'Simulations',
    paragraphs: [
      'Tes simulations enregistrées, pour comparer plusieurs scénarios d’année. Ouvre-en une pour la modifier, ou duplique-la.',
    ],
  },
  overview: {
    title: 'Simulation',
    paragraphs: [
      'Ton année projetée de janvier à décembre, à partir du template par défaut et des sorties annuelles.',
      'Change le salaire, ajoute une ligne pour un mois ou pour tous, et lis tout de suite le bilan annuel.',
    ],
  },
};
