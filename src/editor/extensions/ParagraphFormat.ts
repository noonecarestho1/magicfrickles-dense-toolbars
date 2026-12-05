import { Extension } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    paragraphFormat: {
      /** Line spacing for every paragraph in the selection, for example "1.5". */
      setParagraphLineHeight: (lineHeight: string) => ReturnType;
      /** Marks the selected paragraphs as "title" or "subtitle", or null for a normal paragraph. */
      setParagraphStyleName: (styleName: "title" | "subtitle" | null) => ReturnType;
    };
  }
}

/**
 * Two paragraph level attributes:
 *
 * - lineHeight: line spacing for the whole paragraph. The LineHeight that ships with
 *   @tiptap/extension-text-style is an inline mark, so it only changes the selected
 *   words. Line spacing in a word processor belongs to the paragraph, so this is a
 *   small block attribute instead.
 * - styleName: "title" or "subtitle", rendered as a class. This is how the Styles
 *   tool offers "Title" without a separate node type.
 */
export const ParagraphFormat = Extension.create({
  name: "paragraphFormat",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (element) => element.style.lineHeight || null,
            renderHTML: (attributes) => {
              if (!attributes.lineHeight) return {};
              return { style: `line-height: ${attributes.lineHeight}` };
            },
          },
        },
      },
      {
        types: ["paragraph"],
        attributes: {
          styleName: {
            default: null,
            // A new paragraph after the title should be a normal paragraph.
            keepOnSplit: false,
            parseHTML: (element) => element.getAttribute("data-style-name"),
            renderHTML: (attributes) => {
              if (!attributes.styleName) return {};
              return {
                "data-style-name": attributes.styleName,
                class: `ed-${attributes.styleName}`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setParagraphLineHeight:
        (lineHeight) =>
        ({ tr, state, dispatch }) => {
          const { from, to } = state.selection;
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name !== "paragraph" && node.type.name !== "heading") return;
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, lineHeight });
          });
          if (dispatch) dispatch(tr);
          return true;
        },

      setParagraphStyleName:
        (styleName) =>
        ({ commands }) =>
          commands.updateAttributes("paragraph", { styleName }),
    };
  },
});
