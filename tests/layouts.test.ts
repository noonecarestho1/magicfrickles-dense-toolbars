import { describe, expect, it } from "vitest";
import { layoutInitial, newLayout, seedLayouts, validateLayoutName } from "../src/state/layouts";
import { MAX_ADAPTIVE, MAX_LAYOUTS, MAX_PINNED } from "../src/state/types";

describe("seedLayouts", () => {
  const layouts = seedLayouts();

  it("has the three task layouts in order", () => {
    expect(layouts.map((layout) => layout.id)).toEqual(["english-homework", "math-homework", "statistics"]);
    expect(layouts.map((layout) => layout.name)).toEqual(["English Homework", "Math Homework", "Statistics"]);
    expect(layouts.length).toBeLessThanOrEqual(MAX_LAYOUTS);
  });

  it("English Homework matches the plan", () => {
    expect(layouts[0].pinned).toEqual(["bold", "italic", "underline"]);
    expect(layouts[0].adaptive).toEqual(["styles", "table", "link", "image", "read-aloud"]);
  });

  it("Math Homework matches the plan", () => {
    expect(layouts[1].pinned).toEqual(["bold", "equation", "superscript"]);
    expect(layouts[1].adaptive).toEqual(["subscript", "table", "numbered-list", "styles", "link"]);
  });

  it("Statistics matches the plan", () => {
    expect(layouts[2].pinned).toEqual(["table", "bold", "equation"]);
    expect(layouts[2].adaptive).toEqual(["bullet-list", "numbered-list", "highlight", "image", "styles"]);
  });

  it("every layout starts unused, within the limits and without a tool in both zones", () => {
    for (const layout of layouts) {
      expect(layout.usage).toEqual({});
      expect(layout.fresh).toEqual([]);
      expect(layout.pinned.length).toBeLessThanOrEqual(MAX_PINNED);
      expect(layout.adaptive.length).toBeLessThanOrEqual(MAX_ADAPTIVE);
      const all = [...layout.pinned, ...layout.adaptive];
      expect(new Set(all).size).toBe(all.length);
    }
  });

  it("returns fresh copies, so changing one result does not change the next", () => {
    const first = seedLayouts();
    first[0].pinned.push("table");
    expect(seedLayouts()[0].pinned).toEqual(["bold", "italic", "underline"]);
  });
});

describe("validateLayoutName", () => {
  const layouts = seedLayouts();

  it("accepts a new name and trims it", () => {
    expect(validateLayoutName("  Lab Report  ", layouts)).toEqual({ ok: true, value: "Lab Report" });
  });

  it("rejects an empty name", () => {
    expect(validateLayoutName("", layouts)).toEqual({ ok: false, error: "Enter a name." });
  });

  it("rejects a name of only spaces", () => {
    expect(validateLayoutName("    ", layouts)).toEqual({ ok: false, error: "Enter a name." });
  });

  it("accepts exactly 30 characters", () => {
    const name = "a".repeat(30);
    expect(validateLayoutName(name, layouts)).toEqual({ ok: true, value: name });
  });

  it("rejects 31 characters", () => {
    expect(validateLayoutName("a".repeat(31), layouts)).toEqual({
      ok: false,
      error: "Keep the name to 30 characters or fewer.",
    });
  });

  it("counts the length after trimming", () => {
    const name = "a".repeat(30);
    expect(validateLayoutName(`   ${name}   `, layouts)).toEqual({ ok: true, value: name });
  });

  it("rejects a name that is taken", () => {
    expect(validateLayoutName("Statistics", layouts)).toEqual({
      ok: false,
      error: "You already have a layout with that name.",
    });
  });

  it("treats upper and lower case as the same name", () => {
    expect(validateLayoutName("  math HOMEWORK ", layouts).ok).toBe(false);
  });

  it("lets a layout keep its own name when renaming", () => {
    expect(validateLayoutName("Statistics", layouts, "statistics")).toEqual({ ok: true, value: "Statistics" });
    expect(validateLayoutName("STATISTICS", layouts, "statistics")).toEqual({ ok: true, value: "STATISTICS" });
  });

  it("still rejects another layout's name when renaming", () => {
    expect(validateLayoutName("Math Homework", layouts, "statistics").ok).toBe(false);
  });
});

describe("newLayout", () => {
  it("starts with Bold, Italic and Underline pinned and an empty adaptive zone", () => {
    const layout = newLayout("  Lab Report ");
    expect(layout.name).toBe("Lab Report");
    expect(layout.pinned).toEqual(["bold", "italic", "underline"]);
    expect(layout.adaptive).toEqual([]);
    expect(layout.usage).toEqual({});
    expect(layout.fresh).toEqual([]);
  });

  it("gives every layout its own id", () => {
    const ids = [newLayout("One").id, newLayout("Two").id, newLayout("One").id];
    const seedIds = seedLayouts().map((layout) => layout.id);
    expect(new Set([...ids, ...seedIds]).size).toBe(ids.length + seedIds.length);
  });
});

describe("layoutInitial", () => {
  it("is the first letter in upper case", () => {
    expect(layoutInitial("English Homework")).toBe("E");
    expect(layoutInitial("lab report")).toBe("L");
    expect(layoutInitial("  math")).toBe("M");
  });

  it("falls back to a question mark for an empty name", () => {
    expect(layoutInitial("   ")).toBe("?");
  });
});
