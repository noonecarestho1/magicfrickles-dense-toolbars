/**
 * The two zustand stores of the app.
 *  - useUiStore: what is open right now (toast, panels, dialogs). Not saved.
 *  - useToolbarStore: layouts, pins and use counts. Saved to localStorage.
 * The rules themselves live in adaptive.ts and layouts.ts. This file applies them
 * and tells the user what happened with a toast.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getEditor } from "../editor/editorRef";
import { getTool } from "../tools/catalog";
import * as adaptive from "./adaptive";
import { newLayout, seedLayouts, validateLayoutName } from "./layouts";
import { MAX_LAYOUTS, MAX_PINNED, STORAGE_KEYS, STORAGE_PREFIX } from "./types";
import type { LayoutState, ToastAction, ToolbarStore, UiStore } from "./types";

/* ------------------------------------------------------------------ */
/* UI store                                                            */
/* ------------------------------------------------------------------ */

let toastCount = 0;

export const useUiStore = create<UiStore>((set) => ({
  toast: null,
  allToolsOpen: false,
  allToolsCategory: null,
  optionMenu: null,
  isProtected: false,
  findReplaceOpen: false,
  commentsOpen: false,
  zoom: 1,
  dialog: null,
  dictation: "idle",
  readAloud: "idle",

  // One toast at a time: a new toast replaces the one on screen.
  showToast: (toast) => {
    toastCount += 1;
    set({
      toast: {
        ...toast,
        id: `toast-${toastCount}`,
        actions: toast.actions ?? [{ label: "OK" }],
      },
    });
  },
  dismissToast: () => set({ toast: null }),

  // All Tools and the option menu never show at the same time.
  openAllTools: (category) =>
    set({ allToolsOpen: true, allToolsCategory: category ?? null, optionMenu: null }),
  closeAllTools: () => set({ allToolsOpen: false, allToolsCategory: null }),
  openOptionMenu: (toolId, anchor) =>
    set({ optionMenu: { toolId, anchor }, allToolsOpen: false, allToolsCategory: null }),
  closeOptionMenu: () => set({ optionMenu: null }),

  setProtected: (value) => {
    getEditor()?.setEditable(!value);
    set({ isProtected: value });
  },
  setFindReplaceOpen: (open) => set({ findReplaceOpen: open }),
  setCommentsOpen: (open) => set({ commentsOpen: open }),
  openDialog: (kind) => set({ dialog: kind }),
  closeDialog: () => set({ dialog: null }),
  setDictation: (state) => set({ dictation: state }),
  setReadAloud: (state) => set({ readAloud: state }),
  setZoom: (zoom) => set({ zoom }),
}));

/* ------------------------------------------------------------------ */
/* Toolbar store                                                       */
/* ------------------------------------------------------------------ */

const OK: ToastAction = { label: "OK" };

/** The name shown to the user for a tool id ("read-aloud" -> "Read Aloud"). */
function labelOf(toolId: string): string {
  return getTool(toolId)?.label ?? toolId;
}

function findCurrent(state: { layouts: LayoutState[]; currentLayoutId: string }): LayoutState {
  return state.layouts.find((layout) => layout.id === state.currentLayoutId) ?? state.layouts[0];
}

/** Returns the list with the layout of the same id swapped for `layout`. */
function replaceLayout(layouts: LayoutState[], layout: LayoutState): LayoutState[] {
  return layouts.map((existing) => (existing.id === layout.id ? layout : existing));
}

export const useToolbarStore = create<ToolbarStore>()(
  persist(
    (set, get) => {
      /** Saves a changed version of the current layout. */
      const saveLayout = (layout: LayoutState) =>
        set((state) => ({ layouts: replaceLayout(state.layouts, layout) }));

      /** Shows a success toast with Undo (puts the layout back as it was before) and OK. */
      const toastWithUndo = (message: string, before: LayoutState) =>
        useUiStore.getState().showToast({
          message,
          tone: "success",
          actions: [{ label: "Undo", onClick: () => get().restoreLayout(before) }, OK],
        });

      return {
        layouts: seedLayouts(),
        currentLayoutId: "english-homework",

        recordUse: (toolId) => {
          const before = findCurrent(get());
          const { layout, event } = adaptive.recordUse(before, toolId);
          saveLayout(layout);

          if (event.type === "joined") {
            const left = event.usesUntilFront;
            const hint =
              left > 0
                ? ` Use it ${left} more ${left === 1 ? "time" : "times"} and it moves to the front.`
                : "";
            // When the zone was full, say which tool made room, so nothing vanishes without a reason.
            const where = event.replaced
              ? ` in place of ${labelOf(event.replaced)}, which you used least`
              : "";
            useUiStore.getState().showToast({
              message: `${labelOf(toolId)} added to your toolbar${where}.${hint}`,
              tone: "success",
              actions: [OK],
            });
          } else if (event.type === "movedToFront") {
            toastWithUndo(`${labelOf(toolId)} moved to the front because you use it most.`, before);
          }
        },

        pinTool: (toolId) => {
          const before = findCurrent(get());
          if (before.pinned.includes(toolId)) return;
          const after = adaptive.pin(before, toolId);
          if (after === null) {
            useUiStore.getState().showToast({
              message: `Your pinned area is full (${MAX_PINNED} tools). Unpin one first.`,
              tone: "warning",
            });
            return;
          }
          saveLayout(after);
          toastWithUndo(`${labelOf(toolId)} pinned. It stays here through updates and resets.`, before);
        },

        unpinTool: (toolId) => {
          const before = findCurrent(get());
          if (!before.pinned.includes(toolId)) return;
          saveLayout(adaptive.unpin(before, toolId));
          toastWithUndo(
            `${labelOf(toolId)} unpinned. It is now at the front of the tools that adapt to you.`,
            before,
          );
        },

        hideTool: (toolId) => {
          const before = findCurrent(get());
          saveLayout(adaptive.hide(before, toolId));
          toastWithUndo(
            `${labelOf(toolId)} hidden from your toolbar. You can still find it in All tools or search.`,
            before,
          );
        },

        reorderPinned: (fromIndex, toIndex) => {
          const before = findCurrent(get());
          const after = adaptive.reorderPinned(before, fromIndex, toIndex);
          if (after === before) return; // nothing moved
          saveLayout(after);

          const label = labelOf(after.pinned[toIndex]);
          let message = `${label} moved in your pinned tools.`;
          if (toIndex === 0) message = `${label} moved to the front of your pinned tools.`;
          else if (toIndex === after.pinned.length - 1) message = `${label} moved to the end of your pinned tools.`;
          toastWithUndo(message, before);
        },

        switchLayout: (layoutId) => {
          const state = get();
          const previous = findCurrent(state);
          const target = state.layouts.find((layout) => layout.id === layoutId);
          if (!target || target.id === previous.id) return;

          set({ currentLayoutId: target.id });
          const ui = useUiStore.getState();
          ui.closeAllTools();
          ui.closeOptionMenu();
          ui.showToast({
            message: `Switched to ${target.name}. ${previous.name} is saved and one click away.`,
            tone: "success",
            actions: [{ label: "Switch back", onClick: () => get().switchLayout(previous.id) }, OK],
          });
        },

        renameLayout: (layoutId, name) => {
          const state = get();
          const layout = state.layouts.find((candidate) => candidate.id === layoutId);
          if (!layout) return { ok: false, error: "That layout no longer exists." };

          const result = validateLayoutName(name, state.layouts, layoutId);
          if (!result.ok) return result;
          if (result.value === layout.name) return result; // same name, nothing to save

          saveLayout({ ...layout, name: result.value });
          useUiStore.getState().showToast({
            message: `Layout renamed to ${result.value}.`,
            tone: "success",
          });
          return result;
        },

        createLayout: (name) => {
          const state = get();
          if (state.layouts.length >= MAX_LAYOUTS) {
            return { ok: false, error: `You can have up to ${MAX_LAYOUTS} layouts.` };
          }
          const result = validateLayoutName(name, state.layouts);
          if (!result.ok) return result;

          const layout = newLayout(result.value);
          set({ layouts: [...state.layouts, layout], currentLayoutId: layout.id });
          const ui = useUiStore.getState();
          ui.closeAllTools();
          ui.closeOptionMenu();
          ui.showToast({
            message: `Created ${result.value}. It starts with Bold, Italic and Underline pinned.`,
            tone: "success",
          });
          return result;
        },

        restoreLayout: (snapshot) => saveLayout(snapshot),
      };
    },
    {
      name: STORAGE_KEYS.toolbar,
      version: 1,
      // Save the data only, never the action functions.
      partialize: (state) => ({ layouts: state.layouts, currentLayoutId: state.currentLayoutId }),
    },
  ),
);

/** The layout that is on screen. Re-renders the component when it changes. */
export function useCurrentLayout(): LayoutState {
  return useToolbarStore(findCurrent);
}

/** The layout that is on screen, for code outside React. */
export function getCurrentLayout(): LayoutState {
  return findCurrent(useToolbarStore.getState());
}

/** "Reset demo": forgets everything this app saved in the browser and starts over. */
export function resetDemo(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) keys.push(key);
  }
  keys.forEach((key) => localStorage.removeItem(key));
  window.location.reload();
}
