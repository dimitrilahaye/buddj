import expect from "../../../../test-helpers.js";
import LabelSuggestions, {
  LabelUsage,
} from "../../../../../core/models/label-suggestion/LabelSuggestions.js";

function usage(
  label: string,
  count = 1,
  lastUsedAt: string | null = "2026-12-01T00:00:00.000Z"
): LabelUsage {
  return {
    label,
    count,
    lastUsedAt: lastUsedAt === null ? null : new Date(lastUsedAt),
  };
}

describe("Unit | Core | Models | LabelSuggestions", function () {
  it("sugg-01 should suggest nothing below 3 characters", function () {
    const suggestions = new LabelSuggestions([usage("🛒 Courses")]);

    expect(suggestions.search("co")).to.deep.equal([]);
    expect(suggestions.search("  co  ")).to.deep.equal([]);
  });

  it("sugg-02 should suggest a label whose text starts with the query", function () {
    const suggestions = new LabelSuggestions([
      usage("🛒 Courses"),
      usage("🏠 Loyer"),
    ]);

    expect(suggestions.search("cou")).to.deep.equal([
      { emoji: "🛒", text: "Courses" },
    ]);
  });

  it("sugg-03 should suggest a label with a word starting with the query", function () {
    const suggestions = new LabelSuggestions([
      usage("🛒 Leclerc Drive"),
      usage("🏠 Loyer"),
    ]);

    expect(suggestions.search("dri")).to.deep.equal([
      { emoji: "🛒", text: "Leclerc Drive" },
    ]);
  });

  it("sugg-04 should suggest a label whose text contains the query", function () {
    const suggestions = new LabelSuggestions([
      usage("🛒 Leclerc"),
      usage("🏠 Loyer"),
    ]);

    expect(suggestions.search("lerc")).to.deep.equal([
      { emoji: "🛒", text: "Leclerc" },
    ]);
  });

  it("sugg-05 should ignore accents, case and extra spaces on both sides", function () {
    const suggestions = new LabelSuggestions([
      usage("📚 Cantine  École"),
      usage("🏠 Loyer"),
    ]);

    const expected = [{ emoji: "📚", text: "Cantine  École" }];
    expect(suggestions.search("ecole")).to.deep.equal(expected);
    expect(suggestions.search("ÉCOLE")).to.deep.equal(expected);
    expect(suggestions.search("tine ec")).to.deep.equal(expected);
  });

  describe("sugg-06 should tolerate typos depending on the query length", function () {
    const suggestions = new LabelSuggestions([
      usage("🛒 Leclerc Drive"),
      usage("🏠 Loyer"),
    ]);
    const leclerc = [{ emoji: "🛒", text: "Leclerc Drive" }];
    const loyer = [{ emoji: "🏠", text: "Loyer" }];

    it("sugg-06 no typo allowed with 3 characters", function () {
      expect(suggestions.search("lek")).to.deep.equal([]);
    });

    it("sugg-06 one typo allowed from 4 to 6 characters", function () {
      expect(suggestions.search("loyre")).to.deep.equal(loyer);
      expect(suggestions.search("drvie")).to.deep.equal(leclerc);
      expect(suggestions.search("lauer")).to.deep.equal([]);
    });

    it("sugg-06 two typos allowed from 7 characters", function () {
      expect(suggestions.search("lecelrc")).to.deep.equal(leclerc);
      expect(suggestions.search("lacelrc")).to.deep.equal(leclerc);
      expect(suggestions.search("lecelrc drve")).to.deep.equal(leclerc);
      expect(suggestions.search("laxelrc")).to.deep.equal([]);
    });
  });

  describe("sugg-07 should rank suggestions by match, then usage, then recency", function () {
    it("sugg-07 text start, then word start, then contained, then typo", function () {
      const suggestions = new LabelSuggestions([
        usage("💸 Coup de pouce", 20),
        usage("💐 Secours populaire", 10),
        usage("🛒 Mini Courses", 5),
        usage("🎵 Cours de piano", 1),
      ]);

      expect(suggestions.search("cour")).to.deep.equal([
        { emoji: "🎵", text: "Cours de piano" },
        { emoji: "🛒", text: "Mini Courses" },
        { emoji: "💐", text: "Secours populaire" },
        { emoji: "💸", text: "Coup de pouce" },
      ]);
    });

    it("sugg-07 the most used first, then the most recently used, never used last", function () {
      const suggestions = new LabelSuggestions([
        usage("✉️ Courrier", 3, null),
        usage("🛒 Courses", 3, "2026-11-01T00:00:00.000Z"),
        usage("📦 Coursier", 3, "2026-12-01T00:00:00.000Z"),
        usage("🎵 Cours de piano", 5, "2026-01-01T00:00:00.000Z"),
      ]);

      expect(suggestions.search("cour")).to.deep.equal([
        { emoji: "🎵", text: "Cours de piano" },
        { emoji: "📦", text: "Coursier" },
        { emoji: "🛒", text: "Courses" },
        { emoji: "✉️", text: "Courrier" },
      ]);
    });
  });

  describe("sugg-08 should merge a text used with several emojis", function () {
    it("sugg-08 keep the most used emoji", function () {
      const suggestions = new LabelSuggestions([
        usage("🍎 Courses", 2, "2026-12-01T00:00:00.000Z"),
        usage("🛒 Courses", 5, "2026-11-01T00:00:00.000Z"),
      ]);

      expect(suggestions.search("cour")).to.deep.equal([
        { emoji: "🛒", text: "Courses" },
      ]);
    });

    it("sugg-08 keep every emoji tied for most used, the most recent first", function () {
      const suggestions = new LabelSuggestions([
        usage("🛒 Courses", 3, "2026-11-01T00:00:00.000Z"),
        usage("🍎 Courses", 3, "2026-12-01T00:00:00.000Z"),
        usage("🥖 Courses", 1, "2026-12-10T00:00:00.000Z"),
      ]);

      expect(suggestions.search("cour")).to.deep.equal([
        { emoji: "🍎", text: "Courses" },
        { emoji: "🛒", text: "Courses" },
      ]);
    });

    it("sugg-08 rank the merged text with the usage of all its emojis", function () {
      const suggestions = new LabelSuggestions([
        usage("📦 Coursier", 4),
        usage("🛒 Courses", 3),
        usage("🍎 Courses", 2),
      ]);

      expect(suggestions.search("cour")).to.deep.equal([
        { emoji: "🛒", text: "Courses" },
        { emoji: "📦", text: "Coursier" },
      ]);
    });
  });

  it("sugg-09 should show the most recent spelling of a text", function () {
    const suggestions = new LabelSuggestions([
      usage("🛒 Leclerc", 5, "2026-11-01T00:00:00.000Z"),
      usage("🛒 LECLERC", 1, "2026-12-01T00:00:00.000Z"),
      usage("🛒 leclerc", 1, null),
    ]);

    expect(suggestions.search("lecl")).to.deep.equal([
      { emoji: "🛒", text: "LECLERC" },
    ]);
  });

  it("sugg-10 should suggest a label without emoji with no emoji", function () {
    const suggestions = new LabelSuggestions([usage("Courses")]);

    expect(suggestions.search("cour")).to.deep.equal([
      { emoji: null, text: "Courses" },
    ]);
  });

  it("sugg-11 should suggest 8 labels at most, the best ranked ones", function () {
    const suggestions = new LabelSuggestions(
      Array.from({ length: 10 }, (_, i) => usage(`Course ${i}`, 10 - i))
    );

    expect(suggestions.search("cour").map(({ text }) => text)).to.deep.equal(
      Array.from({ length: 8 }, (_, i) => `Course ${i}`)
    );
  });

  describe("sugg-13 should suggest a text without emoji only when it never got one", function () {
    it("sugg-13 tied with an emoji, the emoji wins", function () {
      const suggestions = new LabelSuggestions([
        usage("💰 Liam", 1, "2026-12-01T00:00:00.000Z"),
        usage("Liam", 1, "2026-11-01T00:00:00.000Z"),
      ]);

      expect(suggestions.search("liam")).to.deep.equal([
        { emoji: "💰", text: "Liam" },
      ]);
    });

    it("sugg-13 more used without emoji, the emoji still wins", function () {
      const suggestions = new LabelSuggestions([
        usage("Liam", 5, "2026-12-01T00:00:00.000Z"),
        usage("💰 Liam", 1, "2026-11-01T00:00:00.000Z"),
      ]);

      expect(suggestions.search("liam")).to.deep.equal([
        { emoji: "💰", text: "Liam" },
      ]);
    });

    it("sugg-13 the usage without emoji still counts for the ranking", function () {
      const suggestions = new LabelSuggestions([
        usage("📞 Liam mutuelle", 2),
        usage("💰 Liam", 1),
        usage("Liam", 2),
      ]);

      expect(suggestions.search("liam").map(({ text }) => text)).to.deep.equal([
        "Liam",
        "Liam mutuelle",
      ]);
    });
  });
});
