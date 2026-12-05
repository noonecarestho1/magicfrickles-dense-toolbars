import { Check, MessageSquarePlus, Trash2, X } from "lucide-react";
import "../styles/editor.css";
import {
  deleteComment,
  resolveComment,
  selectCommentText,
  useCommentsStore,
  type CommentRecord,
} from "../editor/commentsStore";
import { getEditor } from "../editor/editorRef";
import { useUiStore } from "../state/store";

/** "Dec 4, 3:15 PM" */
function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function CommentCard({ comment }: { comment: CommentRecord }) {
  const onSelect = () => {
    if (comment.resolved) return;
    if (!selectCommentText(comment.id)) {
      useUiStore.getState().showToast({
        message: "The text this comment was attached to is no longer in the document.",
        tone: "info",
      });
    }
  };

  return (
    <li className={comment.resolved ? "ed-comment-card ed-comment-card--resolved" : "ed-comment-card"}>
      {/* The quote is a button so the commented text can be found with the keyboard too. */}
      <button
        type="button"
        className="ed-comment-card__quote"
        onClick={onSelect}
        disabled={comment.resolved}
        title={comment.resolved ? undefined : "Show this text in the document"}
      >
        {comment.quote || "(no text)"}
      </button>
      <p className="ed-comment-card__text">{comment.text}</p>
      <div className="ed-comment-card__footer">
        <time className="ed-comment-card__time" dateTime={new Date(comment.createdAt).toISOString()}>
          {formatTime(comment.createdAt)}
        </time>
        <span className="dialog__spacer" />
        {!comment.resolved && (
          <button type="button" className="ed-button ed-button--small" onClick={() => resolveComment(comment.id)}>
            <Check size={14} aria-hidden="true" />
            Resolve
          </button>
        )}
        <button
          type="button"
          className="ed-icon-button ed-icon-button--small"
          aria-label="Delete comment"
          title="Delete comment"
          onClick={() => deleteComment(comment.id)}
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

function CommentsPanelBody() {
  const comments = useCommentsStore((state) => state.comments);
  const openComments = comments.filter((comment) => !comment.resolved);
  const resolvedComments = comments.filter((comment) => comment.resolved);

  const onAdd = () => {
    const ui = useUiStore.getState();
    const editor = getEditor();
    if (!editor || editor.state.selection.empty) {
      ui.showToast({ message: "Select text first, then choose Add comment.", tone: "info" });
      return;
    }
    ui.openDialog("comment");
  };

  return (
    <aside className="comments-panel" aria-label="Comments">
      <div className="comments-panel__header">
        <h2 className="comments-panel__title">Comments</h2>
        <button
          type="button"
          className="ed-icon-button"
          aria-label="Close comments"
          onClick={() => useUiStore.getState().setCommentsOpen(false)}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <button type="button" className="ed-button ed-button--primary comments-panel__add" onClick={onAdd}>
        <MessageSquarePlus size={16} aria-hidden="true" />
        Add comment
      </button>

      {comments.length === 0 && (
        <p className="comments-panel__empty">
          No comments yet. Select some text in the document, then choose Add comment.
        </p>
      )}

      {openComments.length > 0 && (
        <ul className="comments-panel__list">
          {openComments.map((comment) => (
            <CommentCard key={comment.id} comment={comment} />
          ))}
        </ul>
      )}

      {resolvedComments.length > 0 && (
        <>
          <h3 className="comments-panel__section">Resolved</h3>
          <ul className="comments-panel__list">
            {resolvedComments.map((comment) => (
              <CommentCard key={comment.id} comment={comment} />
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}

/** Right side panel that lists the comments. Renders nothing while it is closed. */
export function CommentsPanel() {
  const open = useUiStore((state) => state.commentsOpen);
  return open ? <CommentsPanelBody /> : null;
}
