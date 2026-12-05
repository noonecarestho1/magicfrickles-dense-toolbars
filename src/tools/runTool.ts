import { getEditor } from "../editor/editorRef";
import { useToolbarStore, useUiStore } from "../state/store";
import { getTool } from "./catalog";
import type { AnchorPoint, Tool, ToolContext, ToolSource } from "./types";

type RunOptions = {
  source?: ToolSource;
  /** Where the option menu opens for tools that have options. */
  anchor?: AnchorPoint | null;
};

const PROTECTED_MESSAGE =
  "This document is protected, so editing tools are turned off. Choose Stop Protection to edit again.";

/** Checks shared by tools and tool options. Returns the context, or null if the tool may not run. */
function prepare(tool: Tool): ToolContext | null {
  const editor = getEditor();
  if (!editor) return null;
  const ui = useUiStore.getState();

  if (ui.isProtected && tool.editsDocument) {
    ui.showToast({ message: PROTECTED_MESSAGE, tone: "warning" });
    return null;
  }
  // A cursor inside an existing link (or other active mark) is enough to edit it.
  const alreadyActive = tool.isActive?.(editor) ?? false;
  if (tool.needsSelection && editor.state.selection.empty && !alreadyActive) {
    ui.showToast({ message: `Select text first, then choose ${tool.label}.`, tone: "info" });
    return null;
  }
  return { editor, ui };
}

/**
 * Runs the action, then counts the use. If the action answered with a warning
 * (for example "Click inside a table first."), nothing really happened, so the
 * use is not counted and the warning stays on screen.
 */
function runAndRecord(toolId: string, action: () => void): void {
  const before = useUiStore.getState().toast;
  action();
  const after = useUiStore.getState().toast;
  if (after && after !== before && after.tone === "warning") return;
  useToolbarStore.getState().recordUse(toolId);
}

/**
 * The single way to run a tool. The toolbar, All Tools panel, search results and
 * keyboard shortcuts all call this, so every use is counted the same way (rule 1).
 */
export function runTool(toolId: string, options: RunOptions = {}): void {
  const tool = getTool(toolId);
  if (!tool) return;
  const ctx = prepare(tool);
  if (!ctx) return;

  if (tool.options && tool.options.length > 0) {
    // The use is counted when an option is chosen, not when the menu opens.
    const anchor = options.anchor ?? { x: window.innerWidth / 2 - 110, y: 180 };
    ctx.ui.openOptionMenu(tool.id, anchor);
    return;
  }

  runAndRecord(tool.id, () => tool.run(ctx));
}

/** Runs one option of a tool that has options (Font size 14, Heading 1, ...). */
export function runToolOption(toolId: string, optionId: string): void {
  const tool = getTool(toolId);
  const option = tool?.options?.find((candidate) => candidate.id === optionId);
  if (!tool || !option) return;
  const ctx = prepare(tool);
  ctx?.ui.closeOptionMenu();
  if (!ctx) return;

  runAndRecord(tool.id, () => option.run(ctx));
}
