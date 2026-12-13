import type { LabelSuggestionService } from '../application/label-suggestion/label-suggestion-service.js';
import type { LabelSuggestion } from '../application/label-suggestion/label-suggestion-types.js';
import { getReponseDataOrFail } from '../shared/get-reponse-data-or-fail.js';

/**
 * Sans toast en cas d’échec : l’autocomplétion est un confort, une erreur à chaque frappe gênerait la saisie.
 * La validation du drawer signalera de toute façon un serveur injoignable ou une session expirée.
 */
export function createLabelSuggestionServiceFromApi({ apiUrl }: { apiUrl: string }): LabelSuggestionService {
  const baseUrl = apiUrl.replace(/\/$/, '');
  return {
    async suggest({ query, signal }) {
      const url = `${baseUrl}/label-suggestions?${new URLSearchParams({ q: query }).toString()}`;
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
        signal,
      });
      if (!response.ok) throw new Error(`Suggestions de libellés indisponibles (${response.status})`);
      return getReponseDataOrFail<LabelSuggestion[]>(response, '/label-suggestions');
    },
  };
}
