import { describe, expect, it } from "vitest";
import { extractFootnotes } from "./footnotes";

describe("extractFootnotes", () => {
  it("removes one-line definitions from the body and collects their content", () => {
    const result = extractFootnotes(
      "A claim worth qualifying.[^1]\n\n[^1]: The qualification.",
    );

    expect(result.body).not.toContain("[^1]: The qualification.");
    expect(result.notes).toEqual([
      {
        id: "fn-1",
        label: "1",
        content: "The qualification.",
        backReferenceId: "fnref-1",
        backReferenceIds: ["fnref-1"],
      },
    ]);
  });

  it("renders defined references as accessible superscript links", () => {
    const result = extractFootnotes(
      "A claim worth qualifying.[^1]\n\n[^1]: The qualification.",
    );

    expect(result.body).toMatch(
      /<sup\b[^>]*\bid="fnref-1"[^>]*>\s*<a\b(?=[^>]*\bhref="#fn-1")(?=[^>]*\baria-label="Footnote 1")[^>]*>1<\/a>\s*<\/sup>/,
    );
  });

  it("preserves references that have no matching definition", () => {
    const result = extractFootnotes("An unresolved reference.[^404]");

    expect(result.body).toBe("An unresolved reference.[^404]");
    expect(result.notes).toEqual([]);
  });

  it("gives repeated references unique DOM ids and links the note back to the first", () => {
    const result = extractFootnotes(
      "First mention.[^1] Second mention.[^1]\n\n[^1]: Shared note.",
    );
    const referenceIds = [
      ...result.body.matchAll(/<sup\b[^>]*\bid="([^"]+)"/g),
    ].map((match) => match[1]);

    expect(referenceIds).toEqual(["fnref-1", "fnref-1-2"]);
    expect(result.body.match(/href="#fn-1"/g)).toHaveLength(2);
    expect(result.notes).toEqual([
      {
        id: "fn-1",
        label: "1",
        content: "Shared note.",
        backReferenceId: "fnref-1",
        backReferenceIds: ["fnref-1", "fnref-1-2"],
      },
    ]);
  });

  it("leaves footnote syntax inside code or escaped as literal text", () => {
    const result = extractFootnotes(
      [
        "```md",
        "[^1]: This is code, not a definition.",
        "A code reference stays literal.[^1]",
        "```",
        "",
        "Inline `[^1]` and escaped \\[^1] stay literal.",
        "A real note.[^2]",
        "",
        "[^2]: Real definition.",
      ].join("\n"),
    );

    expect(result.body).toContain("[^1]: This is code, not a definition.");
    expect(result.body).toContain("A code reference stays literal.[^1]");
    expect(result.body).toContain("Inline `[^1]` and escaped \\[^1]");
    expect(result.notes.map((note) => note.label)).toEqual(["2"]);
  });

  it("collects indented continuation lines and removes them from the body", () => {
    const result = extractFootnotes(
      [
        "Essay body.[^1]",
        "",
        "[^1]: First line",
        "    continued line",
        "    final line",
        "",
        "Closing paragraph.",
      ].join("\n"),
    );

    expect(result.notes[0]?.content).toBe(
      "First line\ncontinued line\nfinal line",
    );
    expect(result.body).not.toContain("continued line");
    expect(result.body).toContain("Closing paragraph.");
  });
});
