/** Un libellé tel qu'il est stocké (émoji éventuel en tête), avec son usage. */
export type LabelUsage = {
  label: string;
  count: number;
  lastUsedAt: Date | null;
};

export type LabelSuggestion = {
  emoji: string | null;
  text: string;
};

export const MIN_QUERY_LENGTH = 3;
export const MAX_SUGGESTIONS = 8;

const LEADING_EMOJI_RE =
  /^(\p{Extended_Pictographic}(?:\uFE0F|\u200d\p{Extended_Pictographic})*)\s*(.*)$/u;

function splitLeadingEmoji(label: string): LabelSuggestion {
  const trimmed = label.trim();
  const match = trimmed.match(LEADING_EMOJI_RE);
  if (!match) return { emoji: null, text: trimmed };
  return { emoji: match[1], text: match[2].trim() };
}

/** Clé de comparaison : sans accents, en minuscules, espaces fusionnés. */
function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function allowedTypos(query: string): number {
  if (query.length >= 7) return 2;
  if (query.length >= 4) return 1;
  return 0;
}

/** Distance de Damerau-Levenshtein restreinte : une inversion de deux lettres compte pour une faute. */
function typoDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** Compare la saisie au début de chaque mot du texte, sur une longueur voisine de la sienne. */
function isCloseTo(text: string, query: string): boolean {
  const tolerance = allowedTypos(query);
  if (tolerance === 0) return false;
  const wordStarts = [...text.matchAll(/(?:^| )(?=\S)/g)].map(
    (match) => match.index + match[0].length
  );
  return wordStarts.some((start) => {
    for (let length = query.length - tolerance; length <= query.length + tolerance; length++) {
      if (typoDistance(query, text.slice(start, start + length)) <= tolerance) return true;
    }
    return false;
  });
}

/** Plus le rang est bas, meilleure est la correspondance ; null si aucune. */
function matchRank(text: string, query: string): number | null {
  if (text.startsWith(query)) return 0;
  if (text.includes(` ${query}`)) return 1;
  if (text.includes(query)) return 2;
  if (isCloseTo(text, query)) return 3;
  return null;
}

type Usage = { count: number; lastUsedTime: number };

type EmojiVariant = Usage & { emoji: string | null };

/** Toutes les écritures d'un même texte normalisé, avec leur usage cumulé. */
type LabelGroup = Usage & {
  key: string;
  text: string;
  variants: Map<string | null, EmojiVariant>;
};

function addUsage(target: Usage, usage: Usage): void {
  target.count += usage.count;
  target.lastUsedTime = Math.max(target.lastUsedTime, usage.lastUsedTime);
}

function groupByText(usages: LabelUsage[]): LabelGroup[] {
  const groups = new Map<string, LabelGroup>();
  for (const { label, count, lastUsedAt } of usages) {
    const { emoji, text } = splitLeadingEmoji(label);
    const usage = { count, lastUsedTime: lastUsedAt?.getTime() ?? 0 };
    const key = normalize(text);
    const group = groups.get(key) ?? {
      key,
      text,
      count: 0,
      lastUsedTime: 0,
      variants: new Map(),
    };
    if (usage.lastUsedTime > group.lastUsedTime) group.text = text;
    const variant = group.variants.get(emoji) ?? { emoji, count: 0, lastUsedTime: 0 };
    addUsage(group, usage);
    addUsage(variant, usage);
    group.variants.set(emoji, variant);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/**
 * Les émojis les plus utilisés du groupe, tous en cas d'égalité, du plus récent au plus ancien.
 * Le texte sans émoji n'est proposé que si le groupe n'a jamais eu d'émoji.
 */
function preferredEmojis(group: LabelGroup): (string | null)[] {
  const all = [...group.variants.values()];
  const withEmoji = all.filter((variant) => variant.emoji !== null);
  const variants = withEmoji.length > 0 ? withEmoji : all;
  const topCount = Math.max(...variants.map((variant) => variant.count));
  return variants
    .filter((variant) => variant.count === topCount)
    .sort((a, b) => b.lastUsedTime - a.lastUsedTime)
    .map((variant) => variant.emoji);
}

type RankedGroup = { group: LabelGroup; rank: number };

function byRankThenUsageThenRecency(a: RankedGroup, b: RankedGroup): number {
  return (
    a.rank - b.rank ||
    b.group.count - a.group.count ||
    b.group.lastUsedTime - a.group.lastUsedTime
  );
}

export default class LabelSuggestions {
  private readonly groups: LabelGroup[];

  /** Une saisie trop courte ne donne lieu à aucune recherche. */
  static isSearchable(query: string): boolean {
    return normalize(query).length >= MIN_QUERY_LENGTH;
  }

  constructor(usages: LabelUsage[]) {
    this.groups = groupByText(usages);
  }

  search(query: string): LabelSuggestion[] {
    if (!LabelSuggestions.isSearchable(query)) return [];
    const needle = normalize(query);
    return this.groups
      .flatMap((group): RankedGroup[] => {
        const rank = matchRank(group.key, needle);
        return rank === null ? [] : [{ group, rank }];
      })
      .sort(byRankThenUsageThenRecency)
      .flatMap(({ group }) =>
        preferredEmojis(group).map((emoji) => ({ emoji, text: group.text }))
      )
      .slice(0, MAX_SUGGESTIONS);
  }
}
