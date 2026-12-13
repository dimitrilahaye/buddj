/**
 * Autocomplétion d’un champ libellé : propose les libellés déjà saisis (émoji + texte).
 * La première recherche part dès le 3e caractère, les suivantes 300 ms après la dernière frappe ;
 * une recherche plus récente annule la précédente. Choisir une suggestion remplit le champ,
 * transmet la suggestion à l’appelant (pour l’émoji), ferme la liste et retire le focus du champ
 * pour laisser vérifier le formulaire.
 */
import type { SuggestLabelsUseCase } from '../application/label-suggestion/suggest-labels.js';
import type { LabelSuggestion } from '../application/label-suggestion/label-suggestion-types.js';
import { escapeHtml } from './escape.js';

export const LABEL_SUGGESTION_MIN_CHARS = 3;
export const LABEL_SUGGESTION_DEBOUNCE_MS = 300;
/** Écart entre le champ et la liste (0,35rem dans styles.css). */
const LIST_GAP_PX = 6;
/** Marge gardée entre la liste et le bord de l’écran. */
const VIEWPORT_MARGIN_PX = 8;

let listCount = 0;

export function attachLabelAutocomplete({
  input,
  suggestLabels,
  onPick,
}: {
  input: HTMLInputElement;
  suggestLabels: SuggestLabelsUseCase;
  onPick: (suggestion: LabelSuggestion) => void;
}): () => void {
  const listId = `label-suggestions-${++listCount}`;
  const list = document.createElement('ul');
  list.id = listId;
  list.className = 'label-suggestions';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Suggestions de libellés');
  list.hidden = true;
  input.insertAdjacentElement('afterend', list);

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', listId);
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('autocomplete', 'off');

  let suggestions: LabelSuggestion[] = [];
  let activeIndex = -1;
  let searchStarted = false;
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;
  let pending: AbortController | null = null;
  let picking = false;

  const cancelSearch = (): void => {
    clearTimeout(debounceTimer);
    pending?.abort();
    pending = null;
  };

  const close = (): void => {
    suggestions = [];
    activeIndex = -1;
    list.hidden = true;
    list.replaceChildren();
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };

  const optionId = (index: number): string => `${listId}-option-${index}`;

  /** Sous le champ si la liste y tient, sinon au-dessus, bornée à la place disponible jusqu’en haut de l’écran. */
  const place = (): void => {
    list.classList.remove('label-suggestions--above');
    list.style.removeProperty('--label-suggestions-max-height');
    const viewport = window.visualViewport;
    const viewportTop = viewport?.offsetTop ?? 0;
    const viewportBottom = viewportTop + (viewport?.height ?? window.innerHeight);
    const rect = input.getBoundingClientRect();
    const spaceBelow = viewportBottom - rect.bottom - LIST_GAP_PX - VIEWPORT_MARGIN_PX;
    if (list.offsetHeight <= spaceBelow) return;
    const spaceAbove = rect.top - viewportTop - LIST_GAP_PX - VIEWPORT_MARGIN_PX;
    list.classList.add('label-suggestions--above');
    list.style.setProperty('--label-suggestions-max-height', `${Math.max(0, Math.floor(spaceAbove))}px`);
  };

  const onViewportResize = (): void => {
    if (!list.hidden) place();
  };

  const render = (): void => {
    if (suggestions.length === 0) {
      close();
      return;
    }
    list.innerHTML = suggestions
      .map((suggestion, index) => {
        const emoji = suggestion.emoji
          ? `<span class="label-suggestion-emoji">${escapeHtml(suggestion.emoji)}</span> `
          : '';
        const selected = index === activeIndex;
        return `<li id="${optionId(index)}" class="label-suggestion${selected ? ' label-suggestion--active' : ''}" role="option" aria-selected="${selected}" data-suggestion-index="${index}">${emoji}<span class="label-suggestion-text">${escapeHtml(suggestion.text)}</span></li>`;
      })
      .join('');
    list.hidden = false;
    place();
    input.setAttribute('aria-expanded', 'true');
    if (activeIndex >= 0) input.setAttribute('aria-activedescendant', optionId(activeIndex));
    else input.removeAttribute('aria-activedescendant');
  };

  const search = (query: string): void => {
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    suggestLabels({ query, signal: controller.signal })
      .then((found) => {
        if (controller.signal.aborted) return;
        pending = null;
        suggestions = found;
        activeIndex = -1;
        render();
      })
      .catch(() => {
        // Annulée ou en échec : l’autocomplétion reste un confort, la saisie continue sans elle.
        if (!controller.signal.aborted) close();
      });
  };

  const pick = (suggestion: LabelSuggestion): void => {
    cancelSearch();
    searchStarted = false;
    close();
    input.value = suggestion.text;
    // Prévient les autres écouteurs du champ (bouton d’effacement, erreur) sans relancer de recherche.
    picking = true;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    picking = false;
    onPick(suggestion);
    input.blur();
  };

  const onInput = (): void => {
    if (picking) return;
    const query = input.value.trim();
    if (query.length < LABEL_SUGGESTION_MIN_CHARS) {
      cancelSearch();
      searchStarted = false;
      close();
      return;
    }
    if (!searchStarted) {
      searchStarted = true;
      search(query);
      return;
    }
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => search(input.value.trim()), LABEL_SUGGESTION_DEBOUNCE_MS);
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (list.hidden) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      activeIndex = (activeIndex + step + suggestions.length) % suggestions.length;
      render();
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      pick(suggestions[activeIndex]);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      cancelSearch();
      close();
    }
  };

  // Garde le focus dans le champ pendant le tap, sinon le clic sur l’option peut être perdu.
  const onListPointerDown = (event: Event): void => event.preventDefault();
  const onListClick = (event: Event): void => {
    const option = (event.target as Element).closest('[data-suggestion-index]');
    if (!option) return;
    const suggestion = suggestions[Number(option.getAttribute('data-suggestion-index'))];
    if (suggestion) pick(suggestion);
  };

  input.addEventListener('input', onInput);
  input.addEventListener('keydown', onKeyDown);
  list.addEventListener('mousedown', onListPointerDown);
  list.addEventListener('click', onListClick);
  window.visualViewport?.addEventListener('resize', onViewportResize);

  return () => {
    cancelSearch();
    input.removeEventListener('input', onInput);
    input.removeEventListener('keydown', onKeyDown);
    window.visualViewport?.removeEventListener('resize', onViewportResize);
    list.remove();
  };
}
