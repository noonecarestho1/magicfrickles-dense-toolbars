/**
 * The adaptive toolbar rules (build plan, section 5) as pure functions.
 * Nothing here touches React, the store or the DOM, and no function changes its input:
 * each one returns a new LayoutState. That keeps the rules easy to test and makes Undo simple
 * (keep the old layout object and put it back).
 */
import { FRONT_THRESHOLD, MAX_ADAPTIVE, MAX_PINNED } from "./types";
import type { AdaptiveEvent, LayoutState } from "./types";

/** How often a tool was used in this layout (0 when never). */
function usageOf(layout: LayoutState, toolId: string): number {
  return layout.usage[toolId] ?? 0;
}

/**
 * Picks the tool that makes room when the adaptive zone is full:
 * the least used tool that does not carry the NEW badge. Ties go to the one furthest right.
 * If every tool is NEW, the least used of all of them.
 */
function pickToolToReplace(layout: LayoutState): string {
  const settled = layout.adaptive.filter((id) => !layout.fresh.includes(id));
  const candidates = settled.length > 0 ? settled : layout.adaptive;

  let chosen = candidates[0];
  for (const id of candidates) {
    // "<=" so that a later (further right) tool wins a tie.
    if (usageOf(layout, id) <= usageOf(layout, chosen)) chosen = id;
  }
  return chosen;
}

/**
 * How many more uses until this tool would move to the front of the adaptive zone.
 * It needs at least FRONT_THRESHOLD uses and more uses than the tool in slot 1.
 */
export function usesUntilFront(layout: LayoutState, toolId: string): number {
  const frontTool = layout.adaptive[0];
  if (frontTool === undefined || frontTool === toolId) return 0;
  const needed = Math.max(FRONT_THRESHOLD, usageOf(layout, frontTool) + 1);
  return Math.max(0, needed - usageOf(layout, toolId));
}

/**
 * Rules 1 to 4: counts one use of a tool and lets the adaptive zone react.
 * The returned event tells the store which toast to show.
 */
export function recordUse(
  layout: LayoutState,
  toolId: string,
): { layout: LayoutState; event: AdaptiveEvent } {
  // Rule 1: every use counts.
  const count = usageOf(layout, toolId) + 1;
  const next: LayoutState = {
    ...layout,
    pinned: [...layout.pinned],
    adaptive: [...layout.adaptive],
    fresh: [...layout.fresh],
    usage: { ...layout.usage, [toolId]: count },
  };

  // Rule 4: pinned tools never move by themselves.
  if (next.pinned.includes(toolId)) {
    return { layout: next, event: { type: "none" } };
  }

  // Rule 2: a tool from outside the toolbar joins the end of the adaptive zone as NEW.
  if (!next.adaptive.includes(toolId)) {
    let replaced: string | null = null;
    if (next.adaptive.length >= MAX_ADAPTIVE) {
      replaced = pickToolToReplace(next);
      next.adaptive = next.adaptive.filter((id) => id !== replaced);
      next.fresh = next.fresh.filter((id) => id !== replaced);
    }
    next.adaptive.push(toolId);
    next.fresh.push(toolId);
    return {
      layout: next,
      event: { type: "joined", toolId, replaced, usesUntilFront: usesUntilFront(next, toolId) },
    };
  }

  // Rule 3: a tool that is already in the adaptive zone.
  if (count >= FRONT_THRESHOLD) {
    // It is no longer new. From now on it shows its use count instead.
    next.fresh = next.fresh.filter((id) => id !== toolId);

    const frontTool = next.adaptive[0];
    if (frontTool !== toolId && count > usageOf(next, frontTool)) {
      // Move to slot 1. Everything else keeps its order and shifts right by one.
      next.adaptive = [toolId, ...next.adaptive.filter((id) => id !== toolId)];
      return { layout: next, event: { type: "movedToFront", toolId, count } };
    }
  }

  return { layout: next, event: { type: "none" } };
}

/**
 * Rule 5: pins a tool to the end of the pinned zone.
 * Returns null when the pinned zone is full or the tool is pinned already.
 */
export function pin(layout: LayoutState, toolId: string): LayoutState | null {
  if (layout.pinned.includes(toolId)) return null;
  if (layout.pinned.length >= MAX_PINNED) return null;
  return {
    ...layout,
    pinned: [...layout.pinned, toolId],
    adaptive: layout.adaptive.filter((id) => id !== toolId),
    fresh: layout.fresh.filter((id) => id !== toolId),
    usage: { ...layout.usage },
  };
}

/**
 * Rule 6: unpins a tool. It goes to the front of the adaptive zone.
 * If that makes the adaptive zone too long, the last tool drops off.
 */
export function unpin(layout: LayoutState, toolId: string): LayoutState {
  if (!layout.pinned.includes(toolId)) return layout;
  const adaptive = [toolId, ...layout.adaptive.filter((id) => id !== toolId)].slice(0, MAX_ADAPTIVE);
  return {
    ...layout,
    pinned: layout.pinned.filter((id) => id !== toolId),
    adaptive,
    // A tool that dropped off the end must not keep a NEW badge entry.
    fresh: layout.fresh.filter((id) => adaptive.includes(id) && id !== toolId),
    usage: { ...layout.usage },
  };
}

/** Rule 8: hides a tool from the adaptive zone and resets its use count to 0. */
export function hide(layout: LayoutState, toolId: string): LayoutState {
  return {
    ...layout,
    pinned: [...layout.pinned],
    adaptive: layout.adaptive.filter((id) => id !== toolId),
    fresh: layout.fresh.filter((id) => id !== toolId),
    usage: { ...layout.usage, [toolId]: 0 },
  };
}

/** Rule 7: moves one pinned tool from one position to another (drag to reorder). */
export function reorderPinned(layout: LayoutState, fromIndex: number, toIndex: number): LayoutState {
  const last = layout.pinned.length - 1;
  const outOfRange = fromIndex < 0 || fromIndex > last || toIndex < 0 || toIndex > last;
  if (outOfRange || fromIndex === toIndex) return layout;

  const pinned = [...layout.pinned];
  const [moved] = pinned.splice(fromIndex, 1);
  pinned.splice(toIndex, 0, moved);
  return { ...layout, pinned };
}

/**
 * The small badge on an adaptive tool: "NEW" right after it joined,
 * or "×N" with the real use count once it has been used FRONT_THRESHOLD times.
 */
export function badgeFor(layout: LayoutState, toolId: string): string | null {
  if (layout.fresh.includes(toolId)) return "NEW";
  const count = usageOf(layout, toolId);
  if (layout.adaptive.includes(toolId) && count >= FRONT_THRESHOLD) return `×${count}`;
  return null;
}
