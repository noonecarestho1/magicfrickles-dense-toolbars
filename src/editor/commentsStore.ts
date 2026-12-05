import { create } from "zustand";
import { persist } from "zustand/middleware";
import { STORAGE_KEYS } from "../state/types";
import { getEditor } from "./editorRef";
import { addCommentMark, findCommentRange, removeCommentMark } from "./extensions/Comment";

export type CommentRecord = {
  id: string;
  /** What the person wrote. */
  text: string;
  /** The document text the comment is attached to. */
  quote: string;
  /** Milliseconds since 1970 (Date.now()). */
  createdAt: number;
  resolved: boolean;
};

type CommentsStore = {
  comments: CommentRecord[];
  add: (comment: CommentRecord) => void;
  setResolved: (id: string, resolved: boolean) => void;
  remove: (id: string) => void;
};

/** The list of comments, saved in localStorage next to the document. */
export const useCommentsStore = create<CommentsStore>()(
  persist(
    (set) => ({
      comments: [],
      add: (comment) => set((state) => ({ comments: [...state.comments, comment] })),
      setResolved: (id, resolved) =>
        set((state) => ({
          comments: state.comments.map((comment) =>
            comment.id === id ? { ...comment, resolved } : comment,
          ),
        })),
      remove: (id) => set((state) => ({ comments: state.comments.filter((comment) => comment.id !== id) })),
    }),
    { name: STORAGE_KEYS.comments },
  ),
);

function newId(): string {
  return `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Adds a comment on the current selection. Works while the document is protected.
 * Returns false when no text is selected or the comment is empty.
 */
export function addCommentOnSelection(text: string): boolean {
  const editor = getEditor();
  const trimmed = text.trim();
  if (!editor || !trimmed) return false;

  const { from, to, empty } = editor.state.selection;
  if (empty) return false;

  const id = newId();
  const quote = editor.state.doc.textBetween(from, to, " ").trim().slice(0, 160);
  addCommentMark(editor, id, from, to);
  useCommentsStore.getState().add({ id, text: trimmed, quote, createdAt: Date.now(), resolved: false });
  return true;
}

/** Resolving keeps the comment in the list but removes its highlight from the document. */
export function resolveComment(id: string): void {
  const editor = getEditor();
  if (editor) removeCommentMark(editor, id);
  useCommentsStore.getState().setResolved(id, true);
}

export function deleteComment(id: string): void {
  const editor = getEditor();
  if (editor) removeCommentMark(editor, id);
  useCommentsStore.getState().remove(id);
}

/** Selects the commented text in the document and scrolls to it. Returns false if it is gone. */
export function selectCommentText(id: string): boolean {
  const editor = getEditor();
  if (!editor) return false;
  const range = findCommentRange(editor, id);
  if (!range) return false;
  editor.chain().setTextSelection(range).scrollIntoView().run();
  const element = editor.view.dom.querySelector(`[data-comment-id="${id}"]`);
  element?.scrollIntoView({ block: "center", behavior: "smooth" });
  return true;
}
