import { Editor } from "@tiptap/react";
import type { Extensions, JSONContent } from "@tiptap/core";
import { CharacterCount } from "@tiptap/extension-character-count";
import { Highlight } from "@tiptap/extension-highlight";
import { Image } from "@tiptap/extension-image";
import { Subscript } from "@tiptap/extension-subscript";
import { Superscript } from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import { TextAlign } from "@tiptap/extension-text-align";
import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { Placeholder, Selection } from "@tiptap/extensions";
import { StarterKit } from "@tiptap/starter-kit";
import { Comment } from "./extensions/Comment";
import { Equation } from "./extensions/Equation";
import { Indent } from "./extensions/Indent";
import { PageBreak } from "./extensions/PageBreak";
import { ParagraphFormat } from "./extensions/ParagraphFormat";
import { SearchHighlight } from "./extensions/SearchHighlight";

/**
 * Every extension the word processor uses. All of them are MIT licensed open source
 * TipTap packages or small custom extensions from ./extensions (no TipTap Pro).
 */
export function createExtensions(): Extensions {
  return [
    // In TipTap 3 the StarterKit already includes Underline, Link and the list
    // extensions, so they are configured here instead of being added a second time.
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      },
    }),
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    Highlight.configure({ multicolor: true }),
    Subscript,
    Superscript,
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    // Images are stored as data URLs because the app has no backend.
    Image.configure({ allowBase64: true }),
    // Column resizing is off to keep tables simple and stable.
    TableKit.configure({ table: { resizable: false } }),
    CharacterCount,
    Placeholder.configure({ placeholder: "Start typing your document here." }),
    // Keeps the selection visible while focus is in a dialog (link, comment).
    Selection.configure({ className: "ed-blur-selection" }),
    Indent,
    ParagraphFormat,
    PageBreak,
    Equation,
    Comment,
    SearchHighlight,
  ];
}

type CreateEditorOptions = {
  /** Starting document as TipTap JSON. */
  content: JSONContent;
  /** False when the document is protected. */
  editable?: boolean;
  /** Called after every change to the document. */
  onUpdate?: (editor: Editor) => void;
};

/** Creates the one TipTap editor of the app. Page.tsx mounts it with EditorContent. */
export function createEditor({ content, editable = true, onUpdate }: CreateEditorOptions): Editor {
  return new Editor({
    extensions: createExtensions(),
    content,
    editable,
    editorProps: {
      attributes: {
        class: "ed-content",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Document",
        spellcheck: "true",
      },
    },
    onUpdate: ({ editor }) => onUpdate?.(editor as Editor),
  });
}
