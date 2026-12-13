import LabelUsageRepository from "../../ports/repositories/LabelUsageRepository.js";
import SuggestLabelsCommand from "../../commands/SuggestLabelsCommand.js";
import LabelSuggestions, {
  LabelSuggestion,
} from "../../models/label-suggestion/LabelSuggestions.js";

export default class SuggestLabels {
  constructor(public readonly labelUsageRepository: LabelUsageRepository) {}

  async execute(command: SuggestLabelsCommand): Promise<LabelSuggestion[]> {
    if (!LabelSuggestions.isSearchable(command.query)) return [];
    const usages = await this.labelUsageRepository.findAll();
    return new LabelSuggestions(usages).search(command.query);
  }
}
