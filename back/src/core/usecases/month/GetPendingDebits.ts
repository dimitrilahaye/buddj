import PendingDebitRepository, {
  PendingDebits,
} from "../../ports/repositories/PendingDebitRepository.js";

export default class GetPendingDebits {
  constructor(public pendingDebitRepository: PendingDebitRepository) {}

  async execute(): Promise<PendingDebits> {
    return this.pendingDebitRepository.getAll();
  }
}
