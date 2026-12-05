import { Extension, type CommandProps } from "@tiptap/core";

/** One indent step is half an inch, like the Word ruler. */
export const INDENT_STEP_IN = 0.5;
export const MAX_INDENT = 8;

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    indent: {
      /** Moves the selected paragraphs right by one step. Inside a list it nests the item. */
      increaseIndent: () => ReturnType;
      /** Moves the selected paragraphs left by one step. Inside a list it lifts the item. */
      decreaseIndent: () => ReturnType;
    };
  }
}

/**
 * Paragraph indent. Stored as a whole number of steps on paragraphs and headings
 * and rendered as a left margin.
 */
export const Indent = Extension.create({
  name: "indent",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => Number(element.getAttribute("data-indent")) || 0,
            renderHTML: (attributes) => {
              const steps = Number(attributes.indent) || 0;
              if (steps <= 0) return {};
              return {
                "data-indent": String(steps),
                style: `margin-left: ${steps * INDENT_STEP_IN}in`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    // Shared by both commands. `change` is +1 or -1.
    const shift =
      (change: number) =>
      ({ tr, state, dispatch, editor, commands }: CommandProps): boolean => {
        // Lists have their own nesting, so use it instead of a margin.
        if (editor.isActive("listItem")) {
          return change > 0 ? commands.sinkListItem("listItem") : commands.liftListItem("listItem");
        }

        const { from, to } = state.selection;
        let changed = false;
        state.doc.nodesBetween(from, to, (node, pos) => {
          if (node.type.name !== "paragraph" && node.type.name !== "heading") return;
          const currentSteps = Number(node.attrs.indent) || 0;
          const nextSteps = Math.min(MAX_INDENT, Math.max(0, currentSteps + change));
          if (nextSteps === currentSteps) return;
          tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: nextSteps });
          changed = true;
        });
        if (changed && dispatch) dispatch(tr);
        return changed;
      };

    return {
      increaseIndent: () => shift(1),
      decreaseIndent: () => shift(-1),
    };
  },
});
