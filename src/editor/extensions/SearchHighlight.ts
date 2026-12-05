import { Extension } from "@tiptap/core";
import type { Editor } from "@tiptap/core";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

export type SearchMatch = { from: number; to: number };

export type SearchState = {
  query: string;
  matchCase: boolean;
  matches: SearchMatch[];
  /** Index of the current match in `matches`, or -1 when there are none. */
  current: number;
};

type SearchMeta = { query?: string; matchCase?: boolean; current?: number };

const searchKey = new PluginKey<SearchState>("findReplace");

const EMPTY: SearchState = { query: "", matchCase: false, matches: [], current: -1 };

/** Finds every occurrence of the query. Matches never span two paragraphs. */
function findMatches(doc: ProseMirrorNode, query: string, matchCase: boolean): SearchMatch[] {
  const matches: SearchMatch[] = [];
  if (!query) return matches;
  const needle = matchCase ? query : query.toLowerCase();

  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;

    // Build the paragraph text. Inline nodes that are not text (equations, line
    // breaks) take one position in the document, so they become one filler character.
    let text = "";
    node.forEach((child) => {
      text += child.isText ? (child.text ?? "") : "￼";
    });
    const haystack = matchCase ? text : text.toLowerCase();

    let index = haystack.indexOf(needle);
    while (index !== -1) {
      const from = pos + 1 + index;
      matches.push({ from, to: from + needle.length });
      index = haystack.indexOf(needle, index + needle.length);
    }
    return false;
  });
  return matches;
}

/**
 * Find and replace. A ProseMirror plugin keeps the list of matches and paints them
 * with decorations, so searching never changes the document itself.
 */
export const SearchHighlight = Extension.create({
  name: "searchHighlight",

  addProseMirrorPlugins() {
    return [
      new Plugin<SearchState>({
        key: searchKey,
        state: {
          init: () => EMPTY,
          apply(tr, previous) {
            const meta = tr.getMeta(searchKey) as SearchMeta | undefined;
            if (!meta && !tr.docChanged) return previous;

            const query = meta?.query ?? previous.query;
            const matchCase = meta?.matchCase ?? previous.matchCase;
            const matches = findMatches(tr.doc, query, matchCase);

            let current = meta?.current ?? previous.current;
            if (matches.length === 0) current = -1;
            else if (current < 0 || current >= matches.length) current = 0;

            return { query, matchCase, matches, current };
          },
        },
        props: {
          decorations(state) {
            const search = searchKey.getState(state);
            if (!search || search.matches.length === 0) return null;
            const decorations = search.matches.map((match, index) =>
              Decoration.inline(match.from, match.to, {
                class: index === search.current ? "ed-find-match ed-find-current" : "ed-find-match",
              }),
            );
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});

/* ------------------------------------------------------------------ */
/* Helpers used by the Find and replace bar                            */
/* ------------------------------------------------------------------ */

export function getSearchState(editor: Editor): SearchState {
  return searchKey.getState(editor.state) ?? EMPTY;
}

function dispatchMeta(editor: Editor, meta: SearchMeta): void {
  editor.view.dispatch(editor.state.tr.setMeta(searchKey, meta));
}

/** Brings the current match into view without moving keyboard focus. */
function scrollToCurrent(editor: Editor): void {
  requestAnimationFrame(() => {
    if (editor.isDestroyed) return;
    const element = editor.view.dom.querySelector(".ed-find-current");
    element?.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}

/** Starts or updates a search. The first match at or after the cursor becomes current. */
export function setSearch(editor: Editor, query: string, matchCase: boolean): void {
  const cursor = editor.state.selection.from;
  const matches = findMatches(editor.state.doc, query, matchCase);
  const firstAfterCursor = matches.findIndex((match) => match.to >= cursor);
  dispatchMeta(editor, { query, matchCase, current: Math.max(0, firstAfterCursor) });
  scrollToCurrent(editor);
}

export function clearSearch(editor: Editor): void {
  dispatchMeta(editor, { query: "", current: -1 });
}

/** Moves to the next (+1) or previous (-1) match and wraps around at the ends. */
export function stepSearch(editor: Editor, direction: 1 | -1): void {
  const search = getSearchState(editor);
  const total = search.matches.length;
  if (total === 0) return;
  const next = (search.current + direction + total) % total;
  dispatchMeta(editor, { current: next });
  scrollToCurrent(editor);
}

/** Replaces the current match. Returns false when there was nothing to replace. */
export function replaceCurrent(editor: Editor, replacement: string): boolean {
  const search = getSearchState(editor);
  const match = search.matches[search.current];
  if (!match) return false;

  const tr = editor.state.tr;
  if (replacement) tr.insertText(replacement, match.from, match.to);
  else tr.delete(match.from, match.to);
  // The matches are found again after the change, so the same index is now the next match.
  tr.setMeta(searchKey, { current: search.current });
  editor.view.dispatch(tr);
  scrollToCurrent(editor);
  return true;
}

/** Replaces every match in one undo step. Returns how many were replaced. */
export function replaceAll(editor: Editor, replacement: string): number {
  const { matches } = getSearchState(editor);
  if (matches.length === 0) return 0;

  const tr = editor.state.tr;
  // Go from the end to the start so earlier positions stay valid.
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    if (replacement) tr.insertText(replacement, match.from, match.to);
    else tr.delete(match.from, match.to);
  }
  editor.view.dispatch(tr);
  return matches.length;
}
