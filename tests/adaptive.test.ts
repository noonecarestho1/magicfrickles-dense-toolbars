import { describe, expect, it } from "vitest";
import {
  badgeFor,
  hide,
  pin,
  recordUse,
  reorderPinned,
  unpin,
  usesUntilFront,
} from "../src/state/adaptive";
import { seedLayouts } from "../src/state/layouts";
import { MAX_ADAPTIVE, MAX_PINNED } from "../src/state/types";
import type { LayoutState } from "../src/state/types";

/** A small layout to start from. Pass only the parts a test cares about. */
function makeLayout(parts: Partial<LayoutState> = {}): LayoutState {
  return {
    id: "test",
    name: "Test",
    pinned: ["bold", "italic"],
    adaptive: ["styles", "table"],
    usage: {},
    fresh: [],
    ...parts,
  };
}

/** Uses a tool several times in a row and returns the last result. */
function useTimes(layout: LayoutState, toolId: string, times: number) {
  let result = recordUse(layout, toolId);
  for (let i = 1; i < times; i++) result = recordUse(result.layout, toolId);
  return result;
}

describe("recordUse", () => {
  it("counts every use, also for pinned tools", () => {
    const { layout } = useTimes(makeLayout(), "bold", 4);
    expect(layout.usage.bold).toBe(4);
  });

  it("never moves a pinned tool, however often it is used", () => {
    const start = makeLayout();
    const { layout, event } = useTimes(start, "italic", 10);
    expect(event).toEqual({ type: "none" });
    expect(layout.pinned).toEqual(start.pinned);
    expect(layout.adaptive).toEqual(start.adaptive);
    expect(badgeFor(layout, "italic")).toBeNull();
  });

  it("adds a tool from outside the toolbar to the end with a NEW badge", () => {
    const { layout, event } = recordUse(makeLayout(), "dictation");
    expect(layout.adaptive).toEqual(["styles", "table", "dictation"]);
    expect(layout.fresh).toEqual(["dictation"]);
    expect(badgeFor(layout, "dictation")).toBe("NEW");
    expect(event).toEqual({ type: "joined", toolId: "dictation", replaced: null, usesUntilFront: 2 });
  });

  it("has nothing left to do when the new tool joins an empty adaptive zone", () => {
    const { layout, event } = recordUse(makeLayout({ adaptive: [] }), "dictation");
    expect(layout.adaptive).toEqual(["dictation"]);
    expect(event).toMatchObject({ type: "joined", usesUntilFront: 0 });
  });

  it("replaces the least used tool that is not NEW when the zone is full", () => {
    const full = makeLayout({
      adaptive: ["a", "b", "c", "d", "e", "f"],
      usage: { a: 5, b: 2, c: 4, d: 3, e: 6, f: 0 },
      fresh: ["f"], // least used overall, but still NEW, so it is safe
    });
    const { layout, event } = recordUse(full, "dictation");
    expect(layout.adaptive).toEqual(["a", "c", "d", "e", "f", "dictation"]);
    expect(layout.adaptive).toHaveLength(MAX_ADAPTIVE);
    expect(layout.fresh).toEqual(["f", "dictation"]);
    expect(event).toMatchObject({ type: "joined", replaced: "b" });
  });

  it("breaks a tie by replacing the tool furthest right", () => {
    const full = makeLayout({
      adaptive: ["a", "b", "c", "d", "e", "f"],
      usage: { a: 1, b: 0, c: 3, d: 0, e: 2, f: 4 },
    });
    const { layout, event } = recordUse(full, "dictation");
    expect(event).toMatchObject({ replaced: "d" });
    expect(layout.adaptive).toEqual(["a", "b", "c", "e", "f", "dictation"]);
  });

  it("replaces the least used tool overall when every tool is NEW", () => {
    const allFresh = makeLayout({
      adaptive: ["a", "b", "c", "d", "e", "f"],
      usage: { a: 2, b: 1, c: 2, d: 2, e: 2, f: 2 },
      fresh: ["a", "b", "c", "d", "e", "f"],
    });
    const { layout, event } = recordUse(allFresh, "dictation");
    expect(event).toMatchObject({ replaced: "b" });
    expect(layout.fresh).toEqual(["a", "c", "d", "e", "f", "dictation"]);
  });

  it("moves a tool to the front on its third use and shows the real count", () => {
    const { layout, event } = useTimes(makeLayout(), "dictation", 3);
    expect(event).toEqual({ type: "movedToFront", toolId: "dictation", count: 3 });
    // The others shift right by one and keep their order.
    expect(layout.adaptive).toEqual(["dictation", "styles", "table"]);
    expect(layout.fresh).toEqual([]);
    expect(badgeFor(layout, "dictation")).toBe("×3");
  });

  it("does nothing special on the second use", () => {
    const { layout, event } = useTimes(makeLayout(), "dictation", 2);
    expect(event).toEqual({ type: "none" });
    expect(layout.adaptive).toEqual(["styles", "table", "dictation"]);
    expect(badgeFor(layout, "dictation")).toBe("NEW");
  });

  it("does not move a tool while the front tool is used as much or more", () => {
    const start = makeLayout({ usage: { styles: 4 } });
    const third = useTimes(start, "dictation", 3);
    expect(third.event).toEqual({ type: "none" });
    expect(third.layout.adaptive).toEqual(["styles", "table", "dictation"]);
    // Three uses: no longer NEW, shows its count, but stays where it is.
    expect(badgeFor(third.layout, "dictation")).toBe("×3");

    const fourth = recordUse(third.layout, "dictation"); // 4 against 4: a tie is not "more"
    expect(fourth.event).toEqual({ type: "none" });

    const fifth = recordUse(fourth.layout, "dictation"); // 5 against 4
    expect(fifth.event).toEqual({ type: "movedToFront", toolId: "dictation", count: 5 });
    expect(fifth.layout.adaptive).toEqual(["dictation", "styles", "table"]);
  });

  it("keeps the front tool in place when it is used again", () => {
    const start = makeLayout({ usage: { styles: 2 } });
    const { layout, event } = recordUse(start, "styles");
    expect(event).toEqual({ type: "none" });
    expect(layout.adaptive).toEqual(["styles", "table"]);
    expect(badgeFor(layout, "styles")).toBe("×3");
  });

  it("does not change the layout it was given", () => {
    const start = makeLayout({ usage: { styles: 1 }, fresh: ["table"] });
    const copy = structuredClone(start);
    recordUse(start, "dictation");
    recordUse(start, "styles");
    recordUse(start, "bold");
    expect(start).toEqual(copy);
  });
});

describe("usesUntilFront", () => {
  it("needs three uses when the front tool is rarely used", () => {
    expect(usesUntilFront(makeLayout({ usage: { dictation: 1 } }), "dictation")).toBe(2);
  });

  it("needs one more use than the front tool when that is used a lot", () => {
    expect(usesUntilFront(makeLayout({ usage: { styles: 7, table: 2 } }), "table")).toBe(6);
  });

  it("is 0 for the front tool and never negative", () => {
    expect(usesUntilFront(makeLayout({ usage: { styles: 1 } }), "styles")).toBe(0);
    expect(usesUntilFront(makeLayout({ usage: { table: 9 } }), "table")).toBe(0);
  });
});

describe("pin", () => {
  it("moves an adaptive tool to the end of the pinned zone", () => {
    const start = makeLayout({ fresh: ["table"], usage: { table: 1 } });
    const layout = pin(start, "table");
    expect(layout?.pinned).toEqual(["bold", "italic", "table"]);
    expect(layout?.adaptive).toEqual(["styles"]);
    expect(layout?.fresh).toEqual([]);
    expect(layout?.usage.table).toBe(1);
  });

  it("pins a tool that is not on the toolbar yet", () => {
    expect(pin(makeLayout(), "protect-document")?.pinned).toEqual(["bold", "italic", "protect-document"]);
  });

  it("refuses when the pinned zone is full", () => {
    const full = makeLayout({ pinned: ["a", "b", "c", "d", "e", "f"] });
    expect(full.pinned).toHaveLength(MAX_PINNED);
    expect(pin(full, "table")).toBeNull();
  });

  it("refuses a tool that is pinned already", () => {
    expect(pin(makeLayout(), "bold")).toBeNull();
  });
});

describe("unpin", () => {
  it("puts the tool at the front of the adaptive zone", () => {
    const layout = unpin(makeLayout(), "italic");
    expect(layout.pinned).toEqual(["bold"]);
    expect(layout.adaptive).toEqual(["italic", "styles", "table"]);
  });

  it("drops the last adaptive tool when the zone would get too long", () => {
    const start = makeLayout({ adaptive: ["a", "b", "c", "d", "e", "f"], fresh: ["f"] });
    const layout = unpin(start, "bold");
    expect(layout.adaptive).toEqual(["bold", "a", "b", "c", "d", "e"]);
    expect(layout.fresh).toEqual([]);
  });

  it("leaves the layout alone when the tool is not pinned", () => {
    const start = makeLayout();
    expect(unpin(start, "table")).toEqual(start);
  });
});

describe("hide", () => {
  it("removes the tool from the adaptive zone and resets its count", () => {
    const start = makeLayout({ usage: { table: 5, styles: 2 }, fresh: ["table"] });
    const layout = hide(start, "table");
    expect(layout.adaptive).toEqual(["styles"]);
    expect(layout.fresh).toEqual([]);
    expect(layout.usage).toEqual({ table: 0, styles: 2 });
  });

  it("lets a hidden tool start over as NEW when it is used again", () => {
    const hidden = hide(makeLayout({ usage: { table: 5 } }), "table");
    const { layout, event } = recordUse(hidden, "table");
    expect(event).toMatchObject({ type: "joined", toolId: "table" });
    expect(layout.usage.table).toBe(1);
    expect(badgeFor(layout, "table")).toBe("NEW");
  });
});

describe("reorderPinned", () => {
  const start = makeLayout({ pinned: ["bold", "italic", "underline", "table"] });

  it("moves a tool to the front", () => {
    expect(reorderPinned(start, 3, 0).pinned).toEqual(["table", "bold", "italic", "underline"]);
  });

  it("moves a tool to the end", () => {
    expect(reorderPinned(start, 0, 3).pinned).toEqual(["italic", "underline", "table", "bold"]);
  });

  it("moves a tool to the middle", () => {
    expect(reorderPinned(start, 0, 2).pinned).toEqual(["italic", "underline", "bold", "table"]);
  });

  it("ignores positions that do not exist", () => {
    expect(reorderPinned(start, 0, 9).pinned).toEqual(start.pinned);
    expect(reorderPinned(start, -1, 2).pinned).toEqual(start.pinned);
  });

  it("does not touch the adaptive zone", () => {
    expect(reorderPinned(start, 3, 0).adaptive).toEqual(start.adaptive);
  });
});

describe("badgeFor", () => {
  it("shows nothing for tools below three uses, pinned tools and unknown tools", () => {
    const layout = makeLayout({ usage: { styles: 2, bold: 8, dictation: 4 } });
    expect(badgeFor(layout, "styles")).toBeNull();
    expect(badgeFor(layout, "bold")).toBeNull();
    expect(badgeFor(layout, "dictation")).toBeNull(); // used, but not on the toolbar
  });
});

describe("pure functions leave their input alone", () => {
  it("pin, unpin, hide and reorderPinned return new layouts", () => {
    const start = makeLayout({
      pinned: ["bold", "italic", "underline"],
      usage: { table: 3 },
      fresh: ["styles"],
    });
    const copy = structuredClone(start);
    pin(start, "table");
    unpin(start, "bold");
    hide(start, "table");
    reorderPinned(start, 0, 2);
    expect(start).toEqual(copy);
  });
});

describe("Flow 1: bring Dictation forward (milestone M1)", () => {
  const english = seedLayouts()[0];

  it("starts from the English Homework seed", () => {
    expect(english.id).toBe("english-homework");
    expect(english.adaptive).toEqual(["styles", "table", "link", "image", "read-aloud"]);
  });

  it("joins as NEW, moves to the front on the third use, and Undo restores the order", () => {
    // First use, from the All tools panel.
    const first = recordUse(english, "dictation");
    expect(first.layout.adaptive).toEqual(["styles", "table", "link", "image", "read-aloud", "dictation"]);
    expect(badgeFor(first.layout, "dictation")).toBe("NEW");
    expect(first.event).toEqual({
      type: "joined",
      toolId: "dictation",
      replaced: null,
      usesUntilFront: 2, // "Use it 2 more times and it moves to the front."
    });

    // Second use: nothing moves yet.
    const second = recordUse(first.layout, "dictation");
    expect(second.event).toEqual({ type: "none" });
    expect(second.layout.adaptive).toEqual(first.layout.adaptive);
    expect(usesUntilFront(second.layout, "dictation")).toBe(1);

    // Third use: slot 1, with the count badge.
    const third = recordUse(second.layout, "dictation");
    expect(third.event).toEqual({ type: "movedToFront", toolId: "dictation", count: 3 });
    expect(third.layout.adaptive).toEqual(["dictation", "styles", "table", "link", "image", "read-aloud"]);
    expect(badgeFor(third.layout, "dictation")).toBe("×3");

    // Pinned tools did not move at any point.
    expect(third.layout.pinned).toEqual(["bold", "italic", "underline"]);

    // Undo puts back the layout from before the third use, which was never changed.
    const undone = second.layout;
    expect(undone.adaptive).toEqual(["styles", "table", "link", "image", "read-aloud", "dictation"]);
    expect(badgeFor(undone, "dictation")).toBe("NEW");
  });
});
