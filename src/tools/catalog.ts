import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { Editor } from "@tiptap/react";
import {
  ALargeSmall,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  CaseSensitive,
  Hash,
  Highlighter,
  Image,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link,
  List,
  ListOrdered,
  ListTree,
  Lock,
  MessageSquarePlus,
  MessagesSquare,
  Mic,
  NotebookPen,
  Minus,
  Redo2,
  RemoveFormatting,
  Search,
  SeparatorHorizontal,
  Sigma,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Type,
  Underline,
  Undo2,
  UnfoldVertical,
  Volume2,
  ZoomIn,
} from "lucide-react";
import { toggleDictation, toggleReadAloud } from "../editor/speech";
import { useUiStore } from "../state/store";
import type { Tool, ToolContext, ToolOption } from "./types";

/*
 * The single source of truth for every tool. The toolbar, the All Tools panel,
 * search and the context menus all render from this list.
 *
 * runTool.ts already handles the protected document check, the "Select text
 * first" check, opening option menus and counting the use, so the tools below
 * only do their own job.
 */

/* ------------------------------------------------------------------ */
/* Options for the tools that open a small menu                        */
/* ------------------------------------------------------------------ */

const FONT_FAMILIES = [
  { id: "arial", label: "Arial", css: "Arial, Helvetica, sans-serif" },
  { id: "georgia", label: "Georgia", css: "Georgia, serif" },
  { id: "times-new-roman", label: "Times New Roman", css: '"Times New Roman", Times, serif' },
  { id: "courier-new", label: "Courier New", css: '"Courier New", Courier, monospace' },
  { id: "verdana", label: "Verdana", css: "Verdana, Geneva, sans-serif" },
];

const fontFamilyOptions: ToolOption[] = [
  {
    id: "default",
    label: "Inter (Default)",
    previewStyle: { fontFamily: "Inter, system-ui, sans-serif" },
    run: ({ editor }) => editor.chain().focus().unsetFontFamily().run(),
    isActive: (editor) => !editor.getAttributes("textStyle").fontFamily,
  },
  ...FONT_FAMILIES.map(
    (font): ToolOption => ({
      id: font.id,
      label: font.label,
      previewStyle: { fontFamily: font.css },
      run: ({ editor }) => editor.chain().focus().setFontFamily(font.css).run(),
      isActive: (editor) => editor.isActive("textStyle", { fontFamily: font.css }),
    }),
  ),
];

const FONT_SIZES = [10, 11, 12, 14, 16, 18, 24, 32];

const fontSizeOptions: ToolOption[] = FONT_SIZES.map(
  (size): ToolOption => ({
    id: String(size),
    label: `${size} pt`,
    run: ({ editor }) => editor.chain().focus().setFontSize(`${size}pt`).run(),
    isActive: (editor) => editor.isActive("textStyle", { fontSize: `${size}pt` }),
  }),
);

/** Title is a paragraph with a style name. Headings are real heading nodes. */
const stylesOptions: ToolOption[] = [
  {
    id: "normal",
    label: "Normal",
    previewStyle: { fontSize: 15 },
    run: ({ editor }) => editor.chain().focus().setParagraph().setParagraphStyleName(null).run(),
    isActive: (editor) => editor.isActive("paragraph") && !editor.getAttributes("paragraph").styleName,
  },
  {
    id: "title",
    label: "Title",
    previewStyle: { fontSize: 22, fontWeight: 700 },
    run: ({ editor }) => editor.chain().focus().setParagraph().setParagraphStyleName("title").run(),
    isActive: (editor) => editor.isActive("paragraph", { styleName: "title" }),
  },
  ...([1, 2, 3] as const).map(
    (level): ToolOption => ({
      id: `heading-${level}`,
      label: `Heading ${level}`,
      previewStyle: { fontSize: [20, 17, 15][level - 1], fontWeight: 600 },
      run: ({ editor }) => editor.chain().focus().setHeading({ level }).run(),
      isActive: (editor) => editor.isActive("heading", { level }),
    }),
  ),
];

const TEXT_COLORS = [
  { id: "red", label: "Red", color: "#C00000" },
  { id: "orange", label: "Orange", color: "#C55A11" },
  { id: "gold", label: "Gold", color: "#997300" },
  { id: "green", label: "Green", color: "#2E7D32" },
  { id: "teal", label: "Teal", color: "#00796B" },
  { id: "blue", label: "Blue", color: "#2B579A" },
  { id: "purple", label: "Purple", color: "#7030A0" },
  { id: "gray", label: "Gray", color: "#6B6B6B" },
];

const textColorOptions: ToolOption[] = [
  {
    id: "automatic",
    label: "Automatic",
    swatch: "#2A2A2A",
    run: ({ editor }) => editor.chain().focus().unsetColor().run(),
    isActive: (editor) => !editor.getAttributes("textStyle").color,
  },
  ...TEXT_COLORS.map(
    (entry): ToolOption => ({
      id: entry.id,
      label: entry.label,
      swatch: entry.color,
      run: ({ editor }) => editor.chain().focus().setColor(entry.color).run(),
      isActive: (editor) => editor.isActive("textStyle", { color: entry.color }),
    }),
  ),
];

const HIGHLIGHT_COLORS = [
  { id: "yellow", label: "Yellow", color: "#FFF176" },
  { id: "green", label: "Green", color: "#B9F6CA" },
  { id: "cyan", label: "Cyan", color: "#B2EBF2" },
  { id: "pink", label: "Pink", color: "#F8BBD0" },
  { id: "orange", label: "Orange", color: "#FFCC80" },
  { id: "purple", label: "Purple", color: "#D1C4E9" },
  { id: "blue", label: "Blue", color: "#BBDEFB" },
  { id: "gray", label: "Gray", color: "#E0E0E0" },
];

const highlightOptions: ToolOption[] = [
  ...HIGHLIGHT_COLORS.map(
    (entry): ToolOption => ({
      id: entry.id,
      label: entry.label,
      swatch: entry.color,
      run: ({ editor }) => editor.chain().focus().setHighlight({ color: entry.color }).run(),
      isActive: (editor) => editor.isActive("highlight", { color: entry.color }),
    }),
  ),
  {
    id: "none",
    label: "No highlight",
    swatch: "transparent",
    run: ({ editor }) => editor.chain().focus().unsetHighlight().run(),
    isActive: (editor) => !editor.isActive("highlight"),
  },
];

const LINE_SPACINGS = ["1.0", "1.15", "1.5", "2.0"];

const lineSpacingOptions: ToolOption[] = LINE_SPACINGS.map(
  (spacing): ToolOption => ({
    id: spacing,
    label: spacing,
    run: ({ editor }) => editor.chain().focus().setParagraphLineHeight(spacing).run(),
    isActive: (editor) =>
      editor.isActive("paragraph", { lineHeight: spacing }) || editor.isActive("heading", { lineHeight: spacing }),
  }),
);

/** Row and column actions only make sense with the cursor inside a table. */
function inTable(ctx: ToolContext, action: (editor: Editor) => void): void {
  if (!ctx.editor.isActive("table")) {
    ctx.ui.showToast({ message: "Click inside a table first.", tone: "warning" });
    return;
  }
  action(ctx.editor);
}

const tableOptions: ToolOption[] = [
  {
    id: "insert",
    label: "Insert 3x3 table",
    run: ({ editor }) =>
      editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
  },
  {
    id: "add-row",
    label: "Add row below",
    run: (ctx) => inTable(ctx, (editor) => editor.chain().focus().addRowAfter().run()),
  },
  {
    id: "add-column",
    label: "Add column right",
    run: (ctx) => inTable(ctx, (editor) => editor.chain().focus().addColumnAfter().run()),
  },
  {
    id: "delete-row",
    label: "Delete row",
    run: (ctx) => inTable(ctx, (editor) => editor.chain().focus().deleteRow().run()),
  },
  {
    id: "delete-column",
    label: "Delete column",
    run: (ctx) => inTable(ctx, (editor) => editor.chain().focus().deleteColumn().run()),
  },
  {
    id: "delete-table",
    label: "Delete table",
    run: (ctx) => inTable(ctx, (editor) => editor.chain().focus().deleteTable().run()),
  },
];

/* ------------------------------------------------------------------ */
/* Helpers for single tools                                            */
/* ------------------------------------------------------------------ */

/** Tools with options never call `run` (runTool opens their menu instead). */
const opensMenu = () => {};

/** Marks removed by Clear formatting. Links and comments are kept on purpose. */
const FORMATTING_MARKS = ["bold", "italic", "underline", "strike", "subscript", "superscript", "code", "textStyle", "highlight"];

function clearFormatting(editor: Editor): void {
  const chain = editor.chain().focus();
  FORMATTING_MARKS.forEach((mark) => chain.unsetMark(mark));
  chain
    .setParagraph()
    .unsetTextAlign()
    .updateAttributes("paragraph", { styleName: null, lineHeight: null, indent: 0 })
    .run();
}

/** Images are saved inside the document in localStorage, so they have to stay small. */
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

/** Opens the file picker and inserts the chosen image as a data URL. */
function pickImage({ editor, ui }: ToolContext): void {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      ui.showToast({ message: "That file is not an image. Choose a PNG, JPG or GIF.", tone: "warning" });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      ui.showToast({
        message: "That image is too large. Choose one under 1.5 MB so it can be saved in the browser.",
        tone: "warning",
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string" || editor.isDestroyed) return;
      editor.chain().focus().setImage({ src: reader.result, alt: file.name }).run();
    };
    reader.onerror = () => ui.showToast({ message: "The image could not be read.", tone: "warning" });
    reader.readAsDataURL(file);
  };
  input.click();
}

function toggleProtection({ ui }: ToolContext): void {
  const nextValue = !useUiStore.getState().isProtected;
  ui.setProtected(nextValue);
  ui.showToast({
    message: nextValue
      ? "Document protected. Editing is restricted to comments only."
      : "Protection stopped. You can edit again.",
    tone: nextValue ? "warning" : "success",
  });
}


/* ------------------------------------------------------------------ */
/* References and View                                                 */
/* ------------------------------------------------------------------ */

/** Inserts a list of the document's headings at the cursor. */
function insertTableOfContents({ editor, ui }: ToolContext): void {
  const headings: string[] = [];
  editor.state.doc.descendants((node) => {
    if (node.type.name === "heading" && node.textContent.trim()) headings.push(node.textContent.trim());
  });
  if (headings.length === 0) {
    ui.showToast({ message: "There are no headings yet. Use Styles to add a Heading first.", tone: "warning" });
    return;
  }
  editor
    .chain()
    .focus()
    .insertContent([
      { type: "paragraph", content: [{ type: "text", text: "Contents", marks: [{ type: "bold" }] }] },
      {
        type: "bulletList",
        content: headings.map((text) => ({
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text }] }],
        })),
      },
    ])
    .run();
}

/** True for a paragraph that starts with a superscript number, which is how a footnote is stored. */
function isFootnoteParagraph(node: ProseMirrorNode): boolean {
  const first = node.firstChild;
  return (
    node.type.name === "paragraph" &&
    !!first &&
    first.isText &&
    /^\d+$/.test(first.text ?? "") &&
    first.marks.some((mark) => mark.type.name === "superscript")
  );
}

/** Puts the next footnote number at the cursor and starts the matching note at the end of the document. */
function insertFootnote({ editor }: ToolContext): void {
  let existing = 0;
  editor.state.doc.forEach((node) => {
    if (isFootnoteParagraph(node)) existing += 1;
  });
  const number = String(existing + 1);
  const marker = { type: "text", text: number, marks: [{ type: "superscript" }] };

  editor.chain().focus().insertContent(marker).run();
  const end = editor.state.doc.content.size;
  editor
    .chain()
    .insertContentAt(end, [
      // A line separates the notes from the text, added with the first note only.
      ...(existing === 0 ? [{ type: "horizontalRule" }] : []),
      { type: "paragraph", content: [marker, { type: "text", text: " " }] },
    ])
    .focus("end")
    .unsetSuperscript()
    .run();
}

const ZOOM_LEVELS = [75, 90, 100, 125, 150];

const zoomOptions: ToolOption[] = ZOOM_LEVELS.map((percent) => ({
  id: String(percent),
  label: `${percent}%`,
  run: ({ ui }) => ui.setZoom(percent / 100),
  isActive: () => useUiStore.getState().zoom === percent / 100,
}));

/* ------------------------------------------------------------------ */
/* The catalog                                                         */
/* ------------------------------------------------------------------ */

export const TOOLS: Tool[] = [
  /* ---------- Home: text ---------- */
  {
    id: "font-family",
    label: "Font",
    icon: Type,
    category: "Home",
    group: "Font",
    keywords: ["font family", "typeface", "arial", "georgia", "times new roman", "courier", "verdana", "inter"],
    run: opensMenu,
    options: fontFamilyOptions,
    editsDocument: true,
  },
  {
    id: "font-size",
    label: "Font size",
    icon: ALargeSmall,
    category: "Home",
    group: "Font",
    keywords: ["text size", "bigger", "smaller", "larger", "points", "pt", "grow", "shrink"],
    run: opensMenu,
    options: fontSizeOptions,
    editsDocument: true,
  },
  {
    id: "bold",
    label: "Bold",
    icon: Bold,
    category: "Home",
    group: "Font",
    keywords: ["strong", "heavy", "thick", "emphasis", "ctrl b"],
    run: ({ editor }) => editor.chain().focus().toggleBold().run(),
    isActive: (editor) => editor.isActive("bold"),
    editsDocument: true,
  },
  {
    id: "italic",
    label: "Italic",
    icon: Italic,
    category: "Home",
    group: "Font",
    keywords: ["slanted", "emphasis", "oblique", "ctrl i"],
    run: ({ editor }) => editor.chain().focus().toggleItalic().run(),
    isActive: (editor) => editor.isActive("italic"),
    editsDocument: true,
  },
  {
    id: "underline",
    label: "Underline",
    icon: Underline,
    category: "Home",
    group: "Font",
    keywords: ["underscore", "line under", "ctrl u"],
    run: ({ editor }) => editor.chain().focus().toggleUnderline().run(),
    isActive: (editor) => editor.isActive("underline"),
    editsDocument: true,
  },
  {
    id: "strikethrough",
    label: "Strikethrough",
    icon: Strikethrough,
    category: "Home",
    group: "Font",
    keywords: ["strike", "cross out", "line through", "delete text"],
    run: ({ editor }) => editor.chain().focus().toggleStrike().run(),
    isActive: (editor) => editor.isActive("strike"),
    editsDocument: true,
  },
  {
    id: "subscript",
    label: "Subscript",
    icon: Subscript,
    category: "Home",
    group: "Font",
    keywords: ["sub", "below", "lower", "small number", "chemistry", "h2o"],
    // Text cannot be both at once, so turn the other one off first.
    run: ({ editor }) => editor.chain().focus().unsetSuperscript().toggleSubscript().run(),
    isActive: (editor) => editor.isActive("subscript"),
    editsDocument: true,
  },
  {
    id: "superscript",
    label: "Superscript",
    icon: Superscript,
    category: "Home",
    group: "Font",
    keywords: ["super", "above", "raised", "exponent", "power", "squared", "small number"],
    run: ({ editor }) => editor.chain().focus().unsetSubscript().toggleSuperscript().run(),
    isActive: (editor) => editor.isActive("superscript"),
    editsDocument: true,
  },
  {
    id: "text-color",
    label: "Text color",
    icon: Baseline,
    category: "Home",
    group: "Font",
    keywords: ["font color", "colour", "red", "blue", "green", "paint"],
    run: opensMenu,
    options: textColorOptions,
    editsDocument: true,
  },
  {
    id: "highlight",
    label: "Highlight",
    icon: Highlighter,
    category: "Home",
    group: "Font",
    keywords: ["highlighter", "marker", "background color", "yellow", "mark"],
    run: opensMenu,
    options: highlightOptions,
    isActive: (editor) => editor.isActive("highlight"),
    editsDocument: true,
  },
  {
    id: "clear-formatting",
    label: "Clear formatting",
    icon: RemoveFormatting,
    category: "Home",
    group: "Font",
    keywords: ["remove formatting", "reset", "plain text", "erase style", "eraser", "normal"],
    run: ({ editor }) => clearFormatting(editor),
    editsDocument: true,
  },

  /* ---------- Home: paragraph ---------- */
  {
    id: "styles",
    label: "Styles",
    icon: CaseSensitive,
    category: "Home",
    group: "Styles",
    keywords: ["heading", "title", "normal", "h1", "h2", "h3", "header", "paragraph style", "subtitle"],
    run: opensMenu,
    options: stylesOptions,
    editsDocument: true,
  },
  {
    id: "bullet-list",
    label: "Bullet list",
    icon: List,
    category: "Home",
    group: "Paragraph",
    keywords: ["bullets", "unordered list", "dots", "points", "ul"],
    run: ({ editor }) => editor.chain().focus().toggleBulletList().run(),
    isActive: (editor) => editor.isActive("bulletList"),
    editsDocument: true,
  },
  {
    id: "numbered-list",
    label: "Numbered list",
    icon: ListOrdered,
    category: "Home",
    group: "Paragraph",
    keywords: ["numbers", "ordered list", "numbering", "steps", "1 2 3", "ol"],
    run: ({ editor }) => editor.chain().focus().toggleOrderedList().run(),
    isActive: (editor) => editor.isActive("orderedList"),
    editsDocument: true,
  },
  {
    id: "align-left",
    label: "Align left",
    icon: AlignLeft,
    category: "Home",
    group: "Paragraph",
    keywords: ["alignment", "left align", "flush left"],
    run: ({ editor }) => editor.chain().focus().setTextAlign("left").run(),
    // Left is also what a paragraph with no alignment looks like.
    isActive: (editor) =>
      !editor.isActive({ textAlign: "center" }) &&
      !editor.isActive({ textAlign: "right" }) &&
      !editor.isActive({ textAlign: "justify" }),
    editsDocument: true,
  },
  {
    id: "align-center",
    label: "Align center",
    icon: AlignCenter,
    category: "Home",
    group: "Paragraph",
    keywords: ["alignment", "centre", "center align", "middle"],
    run: ({ editor }) => editor.chain().focus().setTextAlign("center").run(),
    isActive: (editor) => editor.isActive({ textAlign: "center" }),
    editsDocument: true,
  },
  {
    id: "align-right",
    label: "Align right",
    icon: AlignRight,
    category: "Home",
    group: "Paragraph",
    keywords: ["alignment", "right align", "flush right"],
    run: ({ editor }) => editor.chain().focus().setTextAlign("right").run(),
    isActive: (editor) => editor.isActive({ textAlign: "right" }),
    editsDocument: true,
  },
  {
    id: "justify",
    label: "Justify",
    icon: AlignJustify,
    category: "Home",
    group: "Paragraph",
    keywords: ["alignment", "justified", "full width", "even edges", "block"],
    run: ({ editor }) => editor.chain().focus().setTextAlign("justify").run(),
    isActive: (editor) => editor.isActive({ textAlign: "justify" }),
    editsDocument: true,
  },

  /* ---------- Home: tools ---------- */
  {
    id: "undo",
    label: "Undo",
    icon: Undo2,
    category: "Home",
    group: "Editing",
    keywords: ["back", "revert", "step back", "mistake", "ctrl z"],
    run: ({ editor }) => editor.chain().focus().undo().run(),
    editsDocument: true,
  },
  {
    id: "redo",
    label: "Redo",
    icon: Redo2,
    category: "Home",
    group: "Editing",
    keywords: ["again", "forward", "repeat", "ctrl y"],
    run: ({ editor }) => editor.chain().focus().redo().run(),
    editsDocument: true,
  },
  {
    id: "find-replace",
    label: "Find and replace",
    icon: Search,
    category: "Home",
    group: "Editing",
    keywords: ["find", "replace", "search text", "look for", "swap words", "ctrl f"],
    run: ({ ui }) => ui.setFindReplaceOpen(true),
  },
  {
    id: "dictation",
    label: "Dictation",
    icon: Mic,
    category: "Home",
    group: "Voice",
    keywords: ["voice", "speech", "microphone", "mic", "speak", "talk", "dictate", "voice typing", "speech to text", "accessibility"],
    run: ({ editor, ui }) => toggleDictation(editor, ui),
    isActive: () => useUiStore.getState().dictation === "listening",
    editsDocument: true,
  },
  {
    id: "read-aloud",
    label: "Read Aloud",
    icon: Volume2,
    category: "Home",
    group: "Voice",
    keywords: ["listen", "text to speech", "narrate", "narrator", "speak", "hear", "audio", "voice", "tts", "accessibility"],
    run: ({ editor, ui }) => toggleReadAloud(editor, ui),
    isActive: () => useUiStore.getState().readAloud === "speaking",
  },

  /* ---------- Insert ---------- */
  {
    id: "link",
    label: "Link",
    icon: Link,
    category: "Insert",
    group: "Links",
    keywords: ["hyperlink", "url", "web address", "website", "href", "ctrl k"],
    run: ({ ui }) => ui.openDialog("link"),
    isActive: (editor) => editor.isActive("link"),
    needsSelection: true,
    editsDocument: true,
  },
  {
    id: "image",
    label: "Image",
    icon: Image,
    category: "Insert",
    group: "Illustrations",
    keywords: ["picture", "photo", "upload", "figure", "graphic", "png", "jpg"],
    run: pickImage,
    editsDocument: true,
  },
  {
    id: "table",
    label: "Table",
    icon: Table,
    category: "Insert",
    group: "Tables",
    keywords: ["grid", "rows", "columns", "cells", "spreadsheet", "add row", "add column"],
    run: opensMenu,
    options: tableOptions,
    isActive: (editor) => editor.isActive("table"),
    editsDocument: true,
  },
  {
    id: "equation",
    label: "Equation",
    icon: Sigma,
    category: "Insert",
    group: "Symbols",
    keywords: ["math", "formula", "latex", "katex", "fraction", "symbol", "algebra", "sum"],
    // The dialog opens with a formula already filled in, so Insert is one click away.
    run: ({ ui }) => ui.openDialog("equation"),
    editsDocument: true,
  },
  {
    id: "horizontal-line",
    label: "Horizontal line",
    icon: Minus,
    category: "Insert",
    group: "Illustrations",
    keywords: ["divider", "rule", "separator", "hr", "line across"],
    run: ({ editor }) => editor.chain().focus().setHorizontalRule().run(),
    editsDocument: true,
  },

  /* ---------- Layout ---------- */
  {
    id: "line-spacing",
    label: "Line spacing",
    icon: UnfoldVertical,
    category: "Layout",
    group: "Paragraph",
    keywords: ["line height", "spacing", "double space", "single space", "leading", "paragraph spacing"],
    run: opensMenu,
    options: lineSpacingOptions,
    editsDocument: true,
  },
  {
    id: "increase-indent",
    label: "Increase indent",
    icon: IndentIncrease,
    category: "Layout",
    group: "Paragraph",
    keywords: ["indent", "tab", "move right", "push in", "nest"],
    run: ({ editor }) => editor.chain().focus().increaseIndent().run(),
    editsDocument: true,
  },
  {
    id: "decrease-indent",
    label: "Decrease indent",
    icon: IndentDecrease,
    category: "Layout",
    group: "Paragraph",
    keywords: ["outdent", "unindent", "move left", "pull back"],
    run: ({ editor }) => editor.chain().focus().decreaseIndent().run(),
    editsDocument: true,
  },
  {
    id: "page-break",
    label: "Page break",
    icon: SeparatorHorizontal,
    category: "Layout",
    group: "Page setup",
    keywords: ["new page", "next page", "break", "split page"],
    run: ({ editor }) => editor.chain().focus().insertPageBreak().run(),
    editsDocument: true,
  },

  /* ---------- Review ---------- */
  {
    id: "comment",
    label: "Comment",
    icon: MessageSquarePlus,
    category: "Review",
    group: "Comments",
    keywords: ["note", "feedback", "annotate", "remark", "review", "margin note"],
    // Not an edit: comments stay allowed while the document is protected.
    run: ({ ui }) => ui.openDialog("comment"),
    needsSelection: true,
  },
  {
    id: "protect-document",
    label: "Protect Document",
    icon: Lock,
    category: "Review",
    group: "Protect",
    keywords: ["lock", "restrict", "password", "read only", "security", "restrict editing", "prevent changes", "secure"],
    run: toggleProtection,
    isActive: () => useUiStore.getState().isProtected,
  },
  {
    id: "word-count",
    label: "Word count",
    icon: Hash,
    category: "Review",
    group: "Proofing",
    keywords: ["count words", "characters", "length", "statistics", "how many words", "paragraphs", "pages"],
    run: ({ ui }) => ui.openDialog("word-count"),
  },

  /* ---------- References ---------- */
  {
    id: "table-of-contents",
    label: "Table of contents",
    icon: ListTree,
    category: "References",
    group: "Table of contents",
    keywords: ["toc", "contents", "outline", "headings list", "index"],
    run: insertTableOfContents,
    editsDocument: true,
  },
  {
    id: "footnote",
    label: "Footnote",
    icon: NotebookPen,
    category: "References",
    group: "Footnotes",
    keywords: ["note", "citation", "cite", "reference", "source", "endnote"],
    run: insertFootnote,
    editsDocument: true,
  },

  /* ---------- View ---------- */
  {
    id: "zoom",
    label: "Zoom",
    icon: ZoomIn,
    category: "View",
    group: "Zoom",
    keywords: ["magnify", "bigger", "smaller", "scale", "enlarge", "page size", "percent"],
    run: () => undefined,
    options: zoomOptions,
  },
  {
    id: "comments-panel",
    label: "Comments panel",
    icon: MessagesSquare,
    category: "View",
    group: "Show",
    keywords: ["show comments", "hide comments", "notes", "feedback", "sidebar", "review pane"],
    run: ({ ui }) => ui.setCommentsOpen(!useUiStore.getState().commentsOpen),
    isActive: () => useUiStore.getState().commentsOpen,
  },
];

const TOOLS_BY_ID = new Map(TOOLS.map((tool) => [tool.id, tool]));

export function getTool(id: string): Tool | undefined {
  return TOOLS_BY_ID.get(id);
}
