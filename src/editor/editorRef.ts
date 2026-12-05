import type { Editor } from "@tiptap/react";
import { useEffect, useReducer, useSyncExternalStore } from "react";

/**
 * The one TipTap editor of the app, shared outside React (runTool, stores).
 * Page.tsx calls setEditor when the editor is created and setEditor(null) on unmount.
 */
let current: Editor | null = null;
const listeners = new Set<() => void>();

export function setEditor(editor: Editor | null): void {
  if (current === editor) return;
  current = editor;
  listeners.forEach((listener) => listener());
}

export function getEditor(): Editor | null {
  return current;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The editor instance, or null before it mounts. */
export function useEditorInstance(): Editor | null {
  return useSyncExternalStore(subscribe, getEditor, getEditor);
}

/**
 * Re-renders the calling component on every editor transaction (typing, selection, formatting),
 * so toolbar buttons can show their active state. Returns the editor.
 */
export function useEditorTick(): Editor | null {
  const editor = useEditorInstance();
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!editor) return;
    editor.on("transaction", bump);
    return () => {
      editor.off("transaction", bump);
    };
  }, [editor]);
  return editor;
}
