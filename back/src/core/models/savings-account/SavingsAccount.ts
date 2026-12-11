import SavingsAccountOperation, { balanceOf } from "./SavingsAccountOperation.js";
import { SavingsAccountOperationNotFoundError } from "../../errors/SavingsAccountErrors.js";

export default class SavingsAccount {
  id: string;
  name: string;
  /** Triées par date décroissante */
  operations: SavingsAccountOperation[];

  constructor(props: {
    id: string;
    name: string;
    operations: SavingsAccountOperation[];
  }) {
    this.id = props.id;
    this.name = props.name;
    this.operations = props.operations;
  }

  /** Solde du compte, calculé à partir des opérations */
  get amount(): number {
    return balanceOf(this.operations);
  }

  addOperation(operation: SavingsAccountOperation): void {
    this.operations.push(operation);
  }

  updateOperation(operation: SavingsAccountOperation): void {
    this.assertHasOperation(operation.id);
    this.operations = this.operations.map((current) =>
      current.id === operation.id ? operation : current
    );
  }

  removeOperation(operationId: string): void {
    this.assertHasOperation(operationId);
    this.operations = this.operations.filter(
      (operation) => operation.id !== operationId
    );
  }

  findOperation(operationId: string): SavingsAccountOperation | undefined {
    return this.operations.find((operation) => operation.id === operationId);
  }

  private assertHasOperation(operationId: string): void {
    if (!this.findOperation(operationId)) {
      throw new SavingsAccountOperationNotFoundError();
    }
  }
}
