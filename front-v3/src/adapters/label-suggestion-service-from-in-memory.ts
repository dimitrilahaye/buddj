import type { LabelSuggestionService } from '../application/label-suggestion/label-suggestion-service.js';
import type { LabelSuggestion } from '../application/label-suggestion/label-suggestion-types.js';

export type InMemoryLabelSuggestionService = LabelSuggestionService & {
  /** Textes envoyés, dans l'ordre des appels. */
  calls: string[];
};

/**
 * Suggestions de test : `suggestionsFor` répond à chaque texte, `delayMsFor` simule la latence.
 * Une requête annulée rejette avec une `AbortError`, comme `fetch`.
 */
export function createLabelSuggestionServiceFromInMemory({
  suggestionsFor = () => [],
  delayMsFor = () => 0,
}: {
  suggestionsFor?: (query: string) => LabelSuggestion[];
  delayMsFor?: (query: string) => number;
} = {}): InMemoryLabelSuggestionService {
  const calls: string[] = [];
  return {
    calls,
    suggest({ query, signal }) {
      calls.push(query);
      return new Promise((resolve, reject) => {
        const abort = (): void => {
          clearTimeout(timer);
          reject(new DOMException('La recherche a été annulée', 'AbortError'));
        };
        const timer = setTimeout(() => {
          signal?.removeEventListener('abort', abort);
          resolve(suggestionsFor(query));
        }, delayMsFor(query));
        if (signal?.aborted) abort();
        else signal?.addEventListener('abort', abort, { once: true });
      });
    },
  };
}
