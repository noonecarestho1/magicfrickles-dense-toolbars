import { describe, expect, it } from "vitest";
import { editDistance, mostUsed, searchTools } from "../src/state/search";
import type { Searchable } from "../src/state/search";

/** A small stand-in for the tool catalog (no icons needed). */
const tools: Searchable[] = [
  { id: "bold", label: "Bold", category: "Home", keywords: ["strong", "heavy", "thick"] },
  { id: "italic", label: "Italic", category: "Home", keywords: ["slanted", "emphasis"] },
  { id: "bullet-list", label: "Bullet list", category: "Home", keywords: ["unordered", "points", "dots"] },
  { id: "find-replace", label: "Find and replace", category: "Home", keywords: ["search", "swap"] },
  { id: "dictation", label: "Dictation", category: "Home", keywords: ["speech", "voice", "microphone", "talk"] },
  { id: "page-break", label: "Page break", category: "Layout", keywords: ["new page", "split"] },
  { id: "table", label: "Table", category: "Insert", keywords: ["grid", "rows", "columns"] },
  { id: "image", label: "Image", category: "Insert", keywords: ["picture", "photo"] },
  { id: "comment", label: "Comment", category: "Review", keywords: ["note", "feedback"] },
  {
    id: "protect-document",
    label: "Protect Document",
    category: "Review",
    keywords: ["lock", "restrict", "password", "read only"],
  },
  { id: "word-count", label: "Word count", category: "Review", keywords: ["statistics", "characters"] },
];

describe("searchTools", () => {
  it("finds Protect Document first for the typo 'protet'", () => {
    const { results, correctedTo } = searchTools("protet", tools);
    expect(results[0].label).toBe("Protect Document");
    // The header reads: SHOWING "PROTECT" · YOU TYPED "PROTET"
    expect(correctedTo).toBe("Protect");
  });

  it("ignores case and spaces around the query", () => {
    const { results, correctedTo } = searchTools("  PROTET ", tools);
    expect(results[0].id).toBe("protect-document");
    expect(correctedTo).toBe("Protect");
  });

  it("puts an exact match first with no correction", () => {
    const { results, correctedTo } = searchTools("bold", tools);
    expect(results[0].label).toBe("Bold");
    expect(correctedTo).toBeNull();
  });

  it("shows no correction for the start of a word", () => {
    const { results, correctedTo } = searchTools("prot", tools);
    expect(results[0].id).toBe("protect-document");
    expect(correctedTo).toBeNull();
  });

  it("finds a tool by keyword with no correction", () => {
    const { results, correctedTo } = searchTools("lock", tools);
    expect(results[0].label).toBe("Protect Document");
    expect(correctedTo).toBeNull();
  });

  it("finds a tool by another keyword", () => {
    expect(searchTools("microphone", tools).results[0].id).toBe("dictation");
    expect(searchTools("picture", tools).results[0].id).toBe("image");
  });

  it("corrects to a keyword when the typo is of a keyword", () => {
    const { results, correctedTo } = searchTools("pasword", tools);
    expect(results[0].id).toBe("protect-document");
    expect(correctedTo).toBe("password");
  });

  it("finds tools by category with no correction", () => {
    const { results, correctedTo } = searchTools("insert", tools);
    expect(results.map((tool) => tool.id).sort()).toEqual(["image", "table"]);
    expect(correctedTo).toBeNull();
  });

  it("forgives other typos too", () => {
    expect(searchTools("tabel", tools).results[0].id).toBe("table");
    expect(searchTools("dictashun", tools).results[0].id).toBe("dictation");
  });

  it("returns nothing for gibberish", () => {
    expect(searchTools("zzzzqqq", tools)).toEqual({ results: [], correctedTo: null });
  });

  it("returns nothing for an empty query", () => {
    expect(searchTools("", tools)).toEqual({ results: [], correctedTo: null });
    expect(searchTools("   ", tools)).toEqual({ results: [], correctedTo: null });
  });
});

describe("editDistance", () => {
  it("counts single letter edits", () => {
    expect(editDistance("protet", "protect")).toBe(1);
    expect(editDistance("bold", "bold")).toBe(0);
    expect(editDistance("", "abc")).toBe(3);
    expect(editDistance("kitten", "sitting")).toBe(3);
  });
});

describe("mostUsed", () => {
  it("lists used tools only, most used first", () => {
    const usage = { table: 2, bold: 7, dictation: 3, italic: 0 };
    expect(mostUsed(usage, tools).map((tool) => tool.id)).toEqual(["bold", "dictation", "table"]);
  });

  it("stops at five by default and at the given limit", () => {
    const usage = { bold: 1, italic: 2, table: 3, image: 4, comment: 5, dictation: 6, "word-count": 7 };
    expect(mostUsed(usage, tools).map((tool) => tool.id)).toEqual([
      "word-count",
      "dictation",
      "comment",
      "image",
      "table",
    ]);
    expect(mostUsed(usage, tools, 2).map((tool) => tool.id)).toEqual(["word-count", "dictation"]);
  });

  it("keeps the catalog order for equally used tools", () => {
    const usage = { table: 2, bold: 2, comment: 2 };
    expect(mostUsed(usage, tools).map((tool) => tool.id)).toEqual(["bold", "table", "comment"]);
  });

  it("is empty when nothing has been used", () => {
    expect(mostUsed({}, tools)).toEqual([]);
  });

  it("does not reorder the list it was given", () => {
    const before = tools.map((tool) => tool.id);
    mostUsed({ "word-count": 9, bold: 1 }, tools);
    expect(tools.map((tool) => tool.id)).toEqual(before);
  });
});
