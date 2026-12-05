import { EditorContent, type Editor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import { useEffect, useState } from "react";
import "katex/dist/katex.min.css";
import "../styles/editor.css";
import { sampleDocument } from "../data/sampleDocument";
import { createEditor } from "../editor/createEditor";
import { setEditor } from "../editor/editorRef";
import { useUiStore } from "../state/store";
import { STORAGE_KEYS } from "../state/types";
import { runTool } from "../tools/runTool";

const SAVE_DELAY_MS = 300;

/** The saved document, or the sample document on a first visit or after a reset. */
function loadDocument(): JSONContent {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.document);
    if (saved) {
      const parsed = JSON.parse(saved) as JSONContent;
      if (parsed && parsed.type === "doc") return parsed;
    }
  } catch {
    // Unreadable data: fall through to the sample document.
  }
  return sampleDocument;
}

/** Tells the person once when the browser storage is full, not on every key press. */
let storageWarningShown = false;

function saveDocument(editor: Editor): void {
  try {
    localStorage.setItem(STORAGE_KEYS.document, JSON.stringify(editor.getJSON()));
    storageWarningShown = false;
  } catch {
    if (storageWarningShown) return;
    storageWarningShown = true;
    useUiStore.getState().showToast({
      message: "The document is too large to save in this browser. Remove an image to keep autosave working.",
      tone: "warning",
    });
  }
}

/** Keyboard shortcuts that run a tool. The key is matched in lower case. */
function shortcutToolId(event: KeyboardEvent): string | null {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;
  const key = event.key.toLowerCase();
  if (event.shiftKey) return key === "z" ? "redo" : null;
  switch (key) {
    case "b":
      return "bold";
    case "i":
      return "italic";
    case "u":
      return "underline";
    case "z":
      return "undo";
    case "y":
      return "redo";
    case "f":
      return "find-replace";
    case "k":
      return "link";
    default:
      return null;
  }
}

/**
 * The white sheet of paper with the TipTap editor on it. The App puts this inside
 * the scrolling gray canvas.
 */
export function Page() {
  const [editor, setLocalEditor] = useState<Editor | null>(null);

  // Create the editor once, load the document and save it after changes.
  useEffect(() => {
    let saveTimer: number | undefined;
    let unsavedChanges = false;

    const instance = createEditor({
      content: loadDocument(),
      editable: !useUiStore.getState().isProtected,
      onUpdate: (updatedEditor) => {
        unsavedChanges = true;
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(() => {
          unsavedChanges = false;
          saveDocument(updatedEditor);
        }, SAVE_DELAY_MS);
      },
    });

    // Save right away when the tab is closed or reloaded inside the delay.
    const flush = () => {
      window.clearTimeout(saveTimer);
      if (unsavedChanges && !instance.isDestroyed) saveDocument(instance);
      unsavedChanges = false;
    };
    window.addEventListener("pagehide", flush);

    setLocalEditor(instance);
    setEditor(instance);

    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      setEditor(null);
      setLocalEditor(null);
      instance.destroy();
    };
  }, []);

  // Shortcuts go through runTool so they count as a use like any other click.
  // The listener runs in the capture phase and stops the event, so TipTap's own
  // Ctrl+B handler never fires and bold is toggled exactly once.
  useEffect(() => {
    if (!editor) return;

    const onKeyDown = (event: KeyboardEvent) => {
      const toolId = shortcutToolId(event);
      if (!toolId) return;

      const target = event.target as Node | null;
      const insideEditor = !!target && !editor.isDestroyed && editor.view.dom.contains(target);
      // Ctrl+F works from anywhere in the app. The other shortcuts belong to the
      // document, so text fields (search box, dialogs) keep their normal behavior.
      if (!insideEditor && toolId !== "find-replace") return;

      event.preventDefault();
      event.stopPropagation();
      runTool(toolId, { source: "shortcut" });
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [editor]);

  return (
    <div className="page">
      <EditorContent editor={editor} className="ed-editor" />
    </div>
  );
}
