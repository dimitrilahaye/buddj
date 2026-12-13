import { LabelUsage } from "../../models/label-suggestion/LabelSuggestions.js";

export default interface LabelUsageRepository {
  /** Usage de chaque libellé de charge ou de dépense, toutes sources confondues */
  findAll(): Promise<LabelUsage[]>;
}
