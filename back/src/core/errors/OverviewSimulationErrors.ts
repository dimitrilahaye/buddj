class OverviewSimulationNotFoundError extends Error {
  constructor() {
    super("Aucune simulation trouvée pour l'id donné");
    this.name = "OverviewSimulationNotFoundError";
  }
}

class OverviewSimulationNameCanNotBeEmptyError extends Error {
  constructor() {
    super("Le nom de la simulation ne peut pas être vide");
    this.name = "OverviewSimulationNameCanNotBeEmptyError";
  }
}

export {
  OverviewSimulationNotFoundError,
  OverviewSimulationNameCanNotBeEmptyError,
};
