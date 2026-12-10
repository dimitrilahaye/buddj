class WeeklyBudgetNotFoundError extends Error {
  constructor() {
    super("Budget inconnu");
    this.name = "WeeklyBudgetNotFoundError";
  }
}

class AccountBudgetNameCantBeEmptyError extends Error {
  constructor() {
    super("Le nom ne peut pas être vide");
    this.name = "AccountBudgetNameCantBeEmptyError";
  }
}

class AccountBudgetCanNotBeRemovedError extends Error {
  constructor() {
    super("Vous ne pouvez pas supprimer ce budget");
    this.name = "AccountBudgetCanNotBeRemovedError";
  }
}

class AccountBudgetInitialBalanceMustBePositiveError extends Error {
  constructor() {
    super("Le montant du budget doit être positif");
    this.name = "AccountBudgetInitialBalanceMustBePositiveError";
  }
}

class AccountBudgetBalanceCanNotBeNegativeError extends Error {
  constructor() {
    super("Le solde du budget ne peut pas devenir négatif");
    this.name = "AccountBudgetBalanceCanNotBeNegativeError";
  }
}

export {
  WeeklyBudgetNotFoundError,
  AccountBudgetInitialBalanceMustBePositiveError,
  AccountBudgetBalanceCanNotBeNegativeError,
  AccountBudgetNameCantBeEmptyError,
  AccountBudgetCanNotBeRemovedError,
};
