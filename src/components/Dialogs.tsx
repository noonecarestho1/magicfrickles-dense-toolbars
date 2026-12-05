import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import "katex/dist/katex.min.css";
import "../styles/editor.css";
import { addCommentOnSelection } from "../editor/commentsStore";
import { useEditorInstance } from "../editor/editorRef";
import { renderLatex } from "../editor/extensions/Equation";
import { computeStats } from "../editor/useEditorStats";
import { useUiStore } from "../state/store";
import { Modal } from "./editor/Modal";

type DialogProps = {
  editor: Editor;
  /** Closes the dialog and puts the cursor back in the document. */
  onClose: () => void;
};

/* ------------------------------------------------------------------ */
/* Link                                                                */
/* ------------------------------------------------------------------ */

/** Trims the address and adds https:// when no protocol was typed. Null if it is not usable. */
function normalizeUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  // Any other protocol (for example javascript:) is refused.
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(trimmed)) return null;
  return `https://${trimmed}`;
}

function LinkDialog({ editor, onClose }: DialogProps) {
  const currentHref = (editor.getAttributes("link").href as string | undefined) ?? "";
  const [url, setUrl] = useState(currentHref);
  const [error, setError] = useState("");

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!url.trim()) {
      setError("Enter a web address, for example sfsu.edu.");
      return;
    }
    const href = normalizeUrl(url);
    if (!href) {
      setError("That does not look like a web address. Try something like sfsu.edu.");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    onClose();
  };

  const onRemove = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    onClose();
  };

  return (
    <Modal title="Link" onClose={onClose}>
      <form className="dialog__form" onSubmit={onSubmit} noValidate>
        <label className="dialog__label" htmlFor="dialog-link-url">
          Web address
        </label>
        <input
          id="dialog-link-url"
          className="dialog__input"
          type="url"
          inputMode="url"
          value={url}
          placeholder="https://example.com"
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "dialog-link-error" : undefined}
          onChange={(event) => {
            setUrl(event.target.value);
            setError("");
          }}
        />
        {error && (
          <p id="dialog-link-error" className="dialog__error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog__actions">
          {currentHref && (
            <button type="button" className="ed-button ed-button--danger" onClick={onRemove}>
              Remove link
            </button>
          )}
          <span className="dialog__spacer" />
          <button type="button" className="ed-button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ed-button ed-button--primary">
            Apply
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Comment                                                             */
/* ------------------------------------------------------------------ */

function CommentDialog({ editor, onClose }: DialogProps) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const { from, to } = editor.state.selection;
  const quote = editor.state.doc.textBetween(from, to, " ").trim();

  // Also called for Ctrl+Enter in the text box, so it accepts any event.
  const onSubmit = (event: FormEvent | KeyboardEvent) => {
    event.preventDefault();
    if (!text.trim()) {
      setError("Write a comment first.");
      return;
    }
    if (!addCommentOnSelection(text)) {
      setError("Select some text in the document first, then add the comment.");
      return;
    }
    const ui = useUiStore.getState();
    ui.setCommentsOpen(true);
    ui.showToast({ message: "Comment added.", tone: "success" });
    onClose();
  };

  return (
    <Modal title="Add comment" onClose={onClose}>
      <form className="dialog__form" onSubmit={onSubmit} noValidate>
        {quote && <blockquote className="ed-quote">{quote.length > 160 ? `${quote.slice(0, 160)}...` : quote}</blockquote>}
        <label className="dialog__label" htmlFor="dialog-comment-text">
          Comment
        </label>
        <textarea
          id="dialog-comment-text"
          className="dialog__input dialog__textarea"
          rows={4}
          value={text}
          placeholder="Write your comment"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "dialog-comment-error" : undefined}
          onChange={(event) => {
            setText(event.target.value);
            setError("");
          }}
          onKeyDown={(event) => {
            // Ctrl+Enter sends, plain Enter makes a new line.
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) onSubmit(event);
          }}
        />
        {error && (
          <p id="dialog-comment-error" className="dialog__error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog__actions">
          <span className="dialog__spacer" />
          <button type="button" className="ed-button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ed-button ed-button--primary">
            Add comment
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Word count                                                          */
/* ------------------------------------------------------------------ */

function WordCountDialog({ editor, onClose }: DialogProps) {
  const stats = computeStats(editor);
  const charactersNoSpaces = editor.getText().replace(/\s/g, "").length;

  const rows: Array<[string, string]> = [
    ["Words", stats.words.toLocaleString()],
    ["Characters (with spaces)", stats.characters.toLocaleString()],
    ["Characters (no spaces)", charactersNoSpaces.toLocaleString()],
    ["Paragraphs", stats.paragraphs.toLocaleString()],
    ["Pages (approximate)", stats.pages.toLocaleString()],
  ];

  return (
    <Modal title="Word count" onClose={onClose}>
      <dl className="ed-stats">
        {rows.map(([label, value]) => (
          <div key={label} className="ed-stats__row">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="dialog__hint">Pages are an estimate of about 500 words per page.</p>
      <div className="dialog__actions">
        <span className="dialog__spacer" />
        <button type="button" className="ed-button ed-button--primary" data-autofocus onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Equation                                                            */
/* ------------------------------------------------------------------ */

const EQUATION_PRESETS = [
  { label: "Quadratic formula", latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" },
  { label: "Fraction", latex: "\\frac{a}{b}" },
  { label: "Sum", latex: "\\sum_{i=1}^{n} x_i" },
  { label: "Mean", latex: "\\bar{x} = \\frac{1}{n} \\sum_{i=1}^{n} x_i" },
  { label: "Pythagorean theorem", latex: "a^2 + b^2 = c^2" },
  { label: "Square root", latex: "\\sqrt{x}" },
];

function EquationDialog({ editor, onClose }: DialogProps) {
  // Starts with a formula filled in, so one click on Insert adds a rendered equation.
  const [latex, setLatex] = useState(EQUATION_PRESETS[0].latex);
  const [error, setError] = useState("");
  const preview = useRef<HTMLDivElement>(null);

  // Live preview.
  useEffect(() => {
    if (preview.current) renderLatex(latex.trim() || "\\text{Preview}", preview.current);
  }, [latex]);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!latex.trim()) {
      setError("Type an equation or pick one of the examples.");
      return;
    }
    editor.chain().focus().insertEquation(latex.trim()).run();
    onClose();
  };

  return (
    <Modal title="Equation" onClose={onClose}>
      <form className="dialog__form" onSubmit={onSubmit} noValidate>
        <div className="ed-chips" role="group" aria-label="Example equations">
          {EQUATION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="ed-chip"
              aria-pressed={latex === preset.latex}
              onClick={() => {
                setLatex(preset.latex);
                setError("");
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <label className="dialog__label" htmlFor="dialog-equation-latex">
          Equation (LaTeX)
        </label>
        <input
          id="dialog-equation-latex"
          className="dialog__input dialog__input--mono"
          type="text"
          value={latex}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "dialog-equation-error" : undefined}
          onChange={(event) => {
            setLatex(event.target.value);
            setError("");
          }}
        />
        {error && (
          <p id="dialog-equation-error" className="dialog__error" role="alert">
            {error}
          </p>
        )}
        <div className="ed-equation-preview" ref={preview} aria-label="Preview" />
        <div className="dialog__actions">
          <span className="dialog__spacer" />
          <button type="button" className="ed-button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="ed-button ed-button--primary" data-autofocus>
            Insert
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Host                                                                */
/* ------------------------------------------------------------------ */

/** Renders the dialog that is open in the UI store, if any. */
export function Dialogs() {
  const dialog = useUiStore((state) => state.dialog);
  const editor = useEditorInstance();
  if (!dialog || !editor) return null;

  const onClose = () => {
    useUiStore.getState().closeDialog();
    // Give focus back to the document. The selection is still there.
    if (!editor.isDestroyed) editor.commands.focus();
  };

  switch (dialog) {
    case "link":
      return <LinkDialog editor={editor} onClose={onClose} />;
    case "comment":
      return <CommentDialog editor={editor} onClose={onClose} />;
    case "word-count":
      return <WordCountDialog editor={editor} onClose={onClose} />;
    case "equation":
      return <EquationDialog editor={editor} onClose={onClose} />;
    default:
      return null;
  }
}
