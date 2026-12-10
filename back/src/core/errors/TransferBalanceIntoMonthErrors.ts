class TransferBalanceIntoMonthError extends Error {
  constructor() {
    super("Erreur lors du transfert");
    this.name = "TransferBalanceIntoMonthError";
  }
}

class TransferAmountMustBePositiveError extends Error {
  constructor() {
    super("Le montant du transfert doit être positif");
    this.name = "TransferAmountMustBePositiveError";
  }
}

export { TransferAmountMustBePositiveError, TransferBalanceIntoMonthError };
