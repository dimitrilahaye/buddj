import type { LabelSuggestion } from './label-suggestion-types.js';

export interface LabelSuggestionService {
  suggest(input: { query: string; signal?: AbortSignal }): Promise<LabelSuggestion[]>;
}
