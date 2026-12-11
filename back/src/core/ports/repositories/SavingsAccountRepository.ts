import SavingsAccount from "../../models/savings-account/SavingsAccount.js";
import SavingsAccountOperation from "../../models/savings-account/SavingsAccountOperation.js";

export default interface SavingsAccountRepository {
  /** Comptes avec leurs opérations, triées par date décroissante */
  findAll(): Promise<SavingsAccount[]>;

  /** Compte avec ses opérations, triées par date décroissante */
  findById(savingsAccountId: string): Promise<SavingsAccount | null>;

  /** Crée ou met à jour l'opération et enregistre le solde calculé par le domaine, atomiquement */
  saveOperation(
    account: SavingsAccount,
    operation: SavingsAccountOperation
  ): Promise<void>;

  /** Supprime l'opération et enregistre le solde calculé par le domaine, atomiquement */
  deleteOperation(account: SavingsAccount, operationId: string): Promise<void>;
}
