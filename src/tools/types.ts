import type { Editor } from "@tiptap/react";
import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import type { UiActions } from "../state/types";

export type ToolCategory = "Home" | "Insert" | "Layout" | "References" | "Review" | "View";

/** Order used by the All Tools panel and the tab row. */
export const CATEGORIES: ToolCategory[] = ["Home", "Insert", "Layout", "References", "Review", "View"];

/** Everything a tool may touch when it runs. */
export type ToolContext = {
  editor: Editor;
  /** App level actions (dialogs, panels, protect, dictation, toasts). */
  ui: UiActions;
};

/**
 * A choice inside a tool that needs one (Font size 12, Heading 1, Line spacing 1.5).
 * Tools with `options` open a small menu instead of running directly.
 */
export type ToolOption = {
  id: string;
  label: string;
  run: (ctx: ToolContext) => void;
  isActive?: (editor: Editor) => boolean;
  /** CSS color shown as a swatch (text color, highlight). */
  swatch?: string;
  /** Inline style used to preview the option label (font family, heading size). */
  previewStyle?: CSSProperties;
};

export type Tool = {
  /** "bold", "dictation", "protect-document" */
  id: string;
  /** Shown under the icon. */
  label: string;
  icon: LucideIcon;
  category: ToolCategory;
  /** Optional heading inside a long tab menu, e.g. Home: "Text", "Paragraph", "Tools". */
  group?: string;
  /** Extra search words, e.g. protect: ["lock", "restrict", "password", "read only"]. */
  keywords: string[];
  /** Calls TipTap commands or app actions. Not called directly when `options` is set. */
  run: (ctx: ToolContext) => void;
  /** Toggle state (bold on, protected on, dictation listening). */
  isActive?: (editor: Editor) => boolean;
  /** If true and nothing is selected, runTool shows the toast "Select text first". */
  needsSelection?: boolean;
  /** If set, runTool opens the option menu and the chosen option runs instead of `run`. */
  options?: ToolOption[];
  /** True for tools that change the document. Blocked with a toast while the document is protected. */
  editsDocument?: boolean;
};

/** Where a tool was triggered from. Every source counts as a use. */
export type ToolSource = "toolbar" | "all-tools" | "search" | "shortcut";

/** Screen point the option menu opens at (usually the bottom left of the clicked button). */
export type AnchorPoint = { x: number; y: number };
