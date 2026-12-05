/**
 * Layouts are toolbars named by task (build plan, section 6).
 * This file holds the three starting layouts and the helpers for naming and creating layouts.
 * Pure functions only, so they can be tested without the store.
 */
import type { LayoutState, NameValidation } from "./types";

export const MAX_NAME_LENGTH = 30;

/** The three layouts a first time user starts with. English Homework is the current one. */
export function seedLayouts(): LayoutState[] {
  return [
    {
      id: "english-homework",
      name: "English Homework",
      pinned: ["bold", "italic", "underline"],
      adaptive: ["styles", "table", "link", "image", "read-aloud"],
      usage: {},
      fresh: [],
    },
    {
      id: "math-homework",
      name: "Math Homework",
      pinned: ["bold", "equation", "superscript"],
      adaptive: ["subscript", "table", "numbered-list", "styles", "link"],
      usage: {},
      fresh: [],
    },
    {
      id: "statistics",
      name: "Statistics",
      pinned: ["table", "bold", "equation"],
      adaptive: ["bullet-list", "numbered-list", "highlight", "image", "styles"],
      usage: {},
      fresh: [],
    },
  ];
}

/**
 * Checks a layout name: trimmed, 1 to 30 characters, and not used by another layout
 * (upper and lower case count as the same name).
 * Pass `ignoreId` when renaming, so a layout may keep its own name.
 */
export function validateLayoutName(
  name: string,
  layouts: LayoutState[],
  ignoreId?: string,
): NameValidation {
  const value = name.trim();
  if (value.length === 0) {
    return { ok: false, error: "Enter a name." };
  }
  if (value.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `Keep the name to ${MAX_NAME_LENGTH} characters or fewer.` };
  }
  const taken = layouts.some(
    (layout) => layout.id !== ignoreId && layout.name.trim().toLowerCase() === value.toLowerCase(),
  );
  if (taken) {
    return { ok: false, error: "You already have a layout with that name." };
  }
  return { ok: true, value };
}

let createdCount = 0;

/** A new layout for another task: Bold, Italic and Underline pinned, nothing adaptive yet. */
export function newLayout(name: string): LayoutState {
  createdCount += 1;
  // Time plus a counter keeps ids unique, also for two layouts made in the same millisecond.
  const id = `layout-${Date.now().toString(36)}-${createdCount}`;
  return {
    id,
    name: name.trim(),
    pinned: ["bold", "italic", "underline"],
    adaptive: [],
    usage: {},
    fresh: [],
  };
}

/** The letter in the round avatar of the layout chip ("E" for English Homework). */
export function layoutInitial(name: string): string {
  const first = name.trim().charAt(0);
  return first ? first.toUpperCase() : "?";
}
