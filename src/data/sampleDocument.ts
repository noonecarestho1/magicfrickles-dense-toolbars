import type { JSONContent } from "@tiptap/core";

/** A normal paragraph of plain text. */
function paragraph(text: string): JSONContent {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

/**
 * The document a first time visitor sees (TipTap JSON). It is mock content adapted
 * from the Phase 4 prototype text. "Reset demo" brings it back.
 */
export const sampleDocument: JSONContent = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      attrs: { styleName: "title" },
      content: [{ type: "text", text: "Dense Toolbars: Phase 5 Prototype" }],
    },
    {
      type: "paragraph",
      attrs: { styleName: "subtitle" },
      content: [{ type: "text", text: "Team Magicfrickles · CSC 642 · Fall 2026" }],
    },
    paragraph(
      "Dense toolbars hide the few tools each person actually uses behind tabs and small, similar looking icons. " +
        "Our Phase 2 interviews showed that people rely on a small personal set of commands, that this set is " +
        "different for every participant, and that updates and resets regularly wipe out the layouts people build " +
        "for themselves.",
    ),
    paragraph(
      "This prototype keeps the user in control. The pinned zone never moves. The adaptive zone orders tools by " +
        "how often they are used, but only after a few uses, and it always explains what changed and offers an " +
        "undo. Layouts are saved by task, so moving from an essay to a math assignment never means rebuilding " +
        "the toolbar.",
    ),
    paragraph(
      "Command search lets people type what they want to do instead of hunting through tabs, and it still finds " +
        "the right tool when a word is misspelled. Any result can be pinned directly from the search list. " +
        "Accessibility tools such as Dictation and Read Aloud are treated like any other command, which means " +
        "they can be pinned to the front instead of living three tabs deep.",
    ),
    paragraph(
      "This working version implements four flows from the Phase 4 design: bringing a buried tool forward " +
        "through use, switching between layouts saved by task, finding a tool with typo tolerant search and " +
        "pinning it, and pinning a tool and dragging it to reorder the pinned zone.",
    ),
  ],
};
