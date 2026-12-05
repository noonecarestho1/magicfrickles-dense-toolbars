import type { AnchorPoint, ToolCategory } from "../tools/types";

/* ------------------------------------------------------------------ */
/* Layouts and the adaptive toolbar (persisted)                        */
/* ------------------------------------------------------------------ */

export const MAX_PINNED = 6;
export const MAX_ADAPTIVE = 6;
export const MAX_LAYOUTS = 5;
/** Uses needed before an adaptive tool can move to the front. */
export const FRONT_THRESHOLD = 3;

export type LayoutState = {
  id: string;
  name: string;
  /** Ordered tool ids. Only the user changes this. */
  pinned: string[];
  /** Ordered tool ids, max MAX_ADAPTIVE. */
  adaptive: string[];
  usage: Record<string, number>;
  /** Tool ids that joined the adaptive zone through use and still show the NEW badge. */
  fresh: string[];
};

/** What happened in the adaptive zone after a use. Drives the toast. */
export type AdaptiveEvent =
  | { type: "none" }
  | { type: "joined"; toolId: string; replaced: string | null; usesUntilFront: number }
  | { type: "movedToFront"; toolId: string; count: number };

export type NameValidation = { ok: true; value: string } | { ok: false; error: string };

export interface ToolbarState {
  layouts: LayoutState[];
  currentLayoutId: string;
}

export interface ToolbarActions {
  /** Rules 1 to 3 of the build plan. Shows the matching toast. */
  recordUse: (toolId: string) => void;
  /** Rule 5. Toast with Undo. Shows a toast and does nothing if the pinned zone is full. */
  pinTool: (toolId: string) => void;
  /** Rule 6. Toast with Undo. */
  unpinTool: (toolId: string) => void;
  /** Rule 8. */
  hideTool: (toolId: string) => void;
  /** Rule 7. Indexes into the current layout's pinned array. Toast with Undo. */
  reorderPinned: (fromIndex: number, toIndex: number) => void;
  /** Toast with "Switch back". */
  switchLayout: (layoutId: string) => void;
  /** Returns the validation result. Saves only when ok. */
  renameLayout: (layoutId: string, name: string) => NameValidation;
  /** Returns the validation result. On ok the new layout becomes current. */
  createLayout: (name: string) => NameValidation;
  /** Replaces the layout with the same id by this snapshot (used by Undo). */
  restoreLayout: (snapshot: LayoutState) => void;
}

export type ToolbarStore = ToolbarState & ToolbarActions;

/* ------------------------------------------------------------------ */
/* UI state (not persisted)                                            */
/* ------------------------------------------------------------------ */

export type ToastAction = {
  label: string;
  /** Runs before the toast is dismissed. Every action dismisses the toast. */
  onClick?: () => void;
};

export type ToastInput = {
  message: string;
  /** Defaults to a single "OK" action when omitted. */
  actions?: ToastAction[];
  /** "success" shows the check icon. */
  tone?: "success" | "info" | "warning";
};

export type Toast = ToastInput & { id: string };

export type DialogKind = "link" | "comment" | "word-count" | "equation";

export interface UiState {
  /** One toast at a time, always in the same spot. A new toast replaces the old one. */
  toast: Toast | null;
  allToolsOpen: boolean;
  /** Category the All Tools panel is filtered to (set when a tab is clicked), or null for all. */
  allToolsCategory: ToolCategory | null;
  /** Open option menu for a tool with options. */
  optionMenu: { toolId: string; anchor: AnchorPoint } | null;
  isProtected: boolean;
  findReplaceOpen: boolean;
  commentsOpen: boolean;
  /** Small modal dialogs owned by the editor side. */
  dialog: DialogKind | null;
  dictation: "idle" | "listening";
  readAloud: "idle" | "speaking";
  /** Page zoom, 1 = 100%. A view setting, so it is not saved. */
  zoom: number;
}

export interface UiActions {
  showToast: (toast: ToastInput) => void;
  dismissToast: () => void;
  openAllTools: (category?: ToolCategory | null) => void;
  closeAllTools: () => void;
  openOptionMenu: (toolId: string, anchor: AnchorPoint) => void;
  closeOptionMenu: () => void;
  /** Also calls editor.setEditable. */
  setProtected: (value: boolean) => void;
  setFindReplaceOpen: (open: boolean) => void;
  setCommentsOpen: (open: boolean) => void;
  openDialog: (kind: DialogKind) => void;
  closeDialog: () => void;
  setDictation: (state: "idle" | "listening") => void;
  setReadAloud: (state: "idle" | "speaking") => void;
  setZoom: (zoom: number) => void;
}

export type UiStore = UiState & UiActions;

/* ------------------------------------------------------------------ */
/* localStorage keys. "Reset demo" removes every key with this prefix. */
/* ------------------------------------------------------------------ */

export const STORAGE_PREFIX = "mf.";
export const STORAGE_KEYS = {
  toolbar: "mf.toolbar.v1",
  document: "mf.document.v1",
  comments: "mf.comments.v1",
} as const;
