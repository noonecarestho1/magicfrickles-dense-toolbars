import { Mark, mergeAttributes } from "@tiptap/core";
import type { Editor } from "@tiptap/core";

/**
 * Marks the text a comment is attached to. Only the id is stored in the document.
 * The comment itself (text, time, resolved) lives in commentsStore.ts.
 */
export const Comment = Mark.create({
  name: "comment",
  // Typing right after a commented phrase should not extend the comment.
  inclusive: false,
  // Two comments may overlap on the same words.
  excludes: "",

  addAttributes() {
    return {
      commentId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-comment-id"),
        renderHTML: (attributes) => ({ "data-comment-id": attributes.commentId }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-comment-id]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { class: "ed-comment" }), 0];
  },
});

/*
 * The helpers below dispatch transactions straight to the view instead of going
 * through editor commands. That way comments keep working while the document is
 * protected (the editor is not editable then, but comments are still allowed).
 */

/** Adds the comment mark to a range of the document. */
export function addCommentMark(editor: Editor, commentId: string, from: number, to: number): void {
  const markType = editor.schema.marks.comment;
  if (!markType || from >= to) return;
  const tr = editor.state.tr.addMark(from, to, markType.create({ commentId }));
  // A comment is not a text edit, so keep it out of the undo history.
  tr.setMeta("addToHistory", false);
  editor.view.dispatch(tr);
}

/** Finds the first and last position covered by a comment, or null if its text is gone. */
export function findCommentRange(editor: Editor, commentId: string): { from: number; to: number } | null {
  let from = -1;
  let to = -1;
  editor.state.doc.descendants((node, pos) => {
    const hasMark = node.marks.some(
      (mark) => mark.type.name === "comment" && mark.attrs.commentId === commentId,
    );
    if (!hasMark) return;
    if (from === -1) from = pos;
    to = pos + node.nodeSize;
  });
  return from === -1 ? null : { from, to };
}

/** Removes the highlight of one comment everywhere in the document. */
export function removeCommentMark(editor: Editor, commentId: string): void {
  const markType = editor.schema.marks.comment;
  if (!markType) return;
  const tr = editor.state.tr;
  editor.state.doc.descendants((node, pos) => {
    node.marks.forEach((mark) => {
      if (mark.type === markType && mark.attrs.commentId === commentId) {
        tr.removeMark(pos, pos + node.nodeSize, mark);
      }
    });
  });
  if (!tr.docChanged) return;
  tr.setMeta("addToHistory", false);
  editor.view.dispatch(tr);
}
