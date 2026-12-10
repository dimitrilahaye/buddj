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

class MonthAlreadyExistsError extends Error {
  constructor() {
    super("Ce mois existe déjà");
    this.name = "MonthAlreadyExistsError";
  }
}

export { MonthAlreadyExistsError, MonthNotArchivedError, MonthNotFoundError };
