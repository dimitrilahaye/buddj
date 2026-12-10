class MonthNotFoundError extends Error {
  constructor() {
    super("Mois inconnu");
    this.name = "MonthNotFoundError";
  }
}

class MonthNotArchivedError extends Error {
  constructor() {
    super("Seul un mois archivé peut être supprimé");
    this.name = "MonthNotArchivedError";
  }
}

export { MonthNotArchivedError, MonthNotFoundError };
