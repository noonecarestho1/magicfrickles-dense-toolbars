import { ChevronDown, ChevronUp, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import "../styles/editor.css";
import { getEditor, useEditorTick } from "../editor/editorRef";
import {
  clearSearch,
  getSearchState,
  replaceAll,
  replaceCurrent,
  setSearch,
  stepSearch,
} from "../editor/extensions/SearchHighlight";
import { useUiStore } from "../state/store";

const PROTECTED_MESSAGE = "This document is protected, so Replace is turned off. Choose Stop Protection to edit again.";

/** The first ancestor that scrolls. That is the gray canvas around the page. */
function findScrollParent(element: HTMLElement | null): HTMLElement | null {
  let current = element?.parentElement ?? null;
  while (current) {
    const overflowY = getComputedStyle(current).overflowY;
    if (overflowY === "auto" || overflowY === "scroll") return current;
    current = current.parentElement;
  }
  return null;
}

/**
 * Keeps the bar docked to the top right corner of the canvas, also when the
 * window is resized or the protect banner pushes the canvas down.
 */
function useCanvasCorner(): CSSProperties {
  const commentsOpen = useUiStore((state) => state.commentsOpen);
  const isProtected = useUiStore((state) => state.isProtected);
  const [corner, setCorner] = useState<CSSProperties>({ top: 196, right: 24 });

  useLayoutEffect(() => {
    const canvas = findScrollParent(document.querySelector<HTMLElement>(".page"));
    if (!canvas) return;

    const measure = () => {
      const canvasBox = canvas.getBoundingClientRect();
      // Stay clear of the comments panel when it is open on the right.
      const panel = document.querySelector<HTMLElement>(".comments-panel");
      const rightEdge = panel ? panel.getBoundingClientRect().left : canvasBox.left + canvas.clientWidth;
      setCorner({ top: canvasBox.top + 12, right: Math.max(12, window.innerWidth - rightEdge + 16) });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [commentsOpen, isProtected]);

  return corner;
}

/** The selected text, if it is short. The Find field starts with it, like in Word. */
function selectedWord(): string {
  const editor = getEditor();
  if (!editor) return "";
  const { from, to, empty } = editor.state.selection;
  if (empty) return "";
  const selected = editor.state.doc.textBetween(from, to, "\n");
  return selected.length <= 60 && !selected.includes("\n") ? selected : "";
}

function FindReplaceBar() {
  const editor = useEditorTick(); // re-renders after every transaction, so the count stays live
  const close = () => useUiStore.getState().setFindReplaceOpen(false);
  const corner = useCanvasCorner();

  const [query, setQuery] = useState(selectedWord);
  const [replacement, setReplacement] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const findInput = useRef<HTMLInputElement>(null);

  // Put the cursor in the Find field when the bar opens.
  useEffect(() => {
    findInput.current?.focus();
    findInput.current?.select();
  }, []);

  // Search again whenever the query or the Match case box changes.
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    setSearch(editor, query, matchCase);
  }, [editor, query, matchCase]);

  // Remove the highlights when the bar closes.
  useEffect(() => {
    if (!editor) return;
    return () => {
      if (!editor.isDestroyed) clearSearch(editor);
    };
  }, [editor]);

  // Ctrl+F while the bar is already open jumps back to the Find field.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "f") {
        event.preventDefault();
        findInput.current?.focus();
        findInput.current?.select();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  if (!editor) return null;

  const search = getSearchState(editor);
  const total = search.matches.length;
  const hasMatches = total > 0;
  const countText = !query ? "" : hasMatches ? `${search.current + 1} of ${total}` : "No matches";

  const closeAndReturn = () => {
    close();
    editor.commands.focus();
  };

  /** Replace and Replace all change the document, so they respect protection. */
  const canEdit = (): boolean => {
    const ui = useUiStore.getState();
    if (!ui.isProtected) return true;
    ui.showToast({ message: PROTECTED_MESSAGE, tone: "warning" });
    return false;
  };

  const onReplace = () => {
    if (!hasMatches || !canEdit()) return;
    replaceCurrent(editor, replacement);
  };

  const onReplaceAll = () => {
    if (!hasMatches || !canEdit()) return;
    const count = replaceAll(editor, replacement);
    useUiStore.getState().showToast({
      message: count === 1 ? "Replaced 1 match." : `Replaced ${count} matches.`,
      tone: "success",
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeAndReturn();
    }
  };

  const onFindKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    stepSearch(editor, event.shiftKey ? -1 : 1);
  };

  const onReplaceKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    onReplace();
  };

  return (
    <div
      className="find-replace"
      role="search"
      aria-label="Find and replace"
      style={corner}
      onKeyDown={onKeyDown}
    >
      <div className="find-replace__row">
        <label className="find-replace__label" htmlFor="find-replace-find">
          Find
        </label>
        <input
          id="find-replace-find"
          ref={findInput}
          className="find-replace__input"
          type="text"
          value={query}
          placeholder="Text to find"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onFindKeyDown}
        />
        <span className="find-replace__count" role="status" aria-live="polite">
          {countText}
        </span>
        <button
          type="button"
          className="ed-icon-button"
          aria-label="Find previous"
          title="Find previous (Shift + Enter)"
          disabled={!hasMatches}
          onClick={() => stepSearch(editor, -1)}
        >
          <ChevronUp size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="ed-icon-button"
          aria-label="Find next"
          title="Find next (Enter)"
          disabled={!hasMatches}
          onClick={() => stepSearch(editor, 1)}
        >
          <ChevronDown size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="ed-icon-button"
          aria-label="Close find and replace"
          title="Close (Escape)"
          onClick={closeAndReturn}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="find-replace__row">
        <label className="find-replace__label" htmlFor="find-replace-replace">
          Replace
        </label>
        <input
          id="find-replace-replace"
          className="find-replace__input"
          type="text"
          value={replacement}
          placeholder="Replace with"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setReplacement(event.target.value)}
          onKeyDown={onReplaceKeyDown}
        />
        <button type="button" className="ed-button" disabled={!hasMatches} onClick={onReplace}>
          Replace
        </button>
        <button type="button" className="ed-button" disabled={!hasMatches} onClick={onReplaceAll}>
          Replace all
        </button>
      </div>

      <label className="find-replace__check">
        <input type="checkbox" checked={matchCase} onChange={(event) => setMatchCase(event.target.checked)} />
        Match case
      </label>
    </div>
  );
}

/** Find and replace bar. Renders nothing until the Find and replace tool opens it. */
export function FindReplace() {
  const open = useUiStore((state) => state.findReplaceOpen);
  return open ? <FindReplaceBar /> : null;
}
