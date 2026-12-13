import type { LabelSuggestionService } from './label-suggestion-service.js';
import type { LabelSuggestion } from './label-suggestion-types.js';

export type SuggestLabelsUseCase = (input: { query: string; signal?: AbortSignal }) => Promise<LabelSuggestion[]>;

export function createSuggestLabels({
  labelSuggestionService,
}: {
  labelSuggestionService: LabelSuggestionService;
}): SuggestLabelsUseCase {
  return (input) => labelSuggestionService.suggest(input);
}
