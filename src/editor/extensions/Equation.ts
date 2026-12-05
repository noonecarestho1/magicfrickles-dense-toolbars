import { Node, mergeAttributes } from "@tiptap/core";
import katex from "katex";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    equation: {
      /** Inserts an inline equation written in LaTeX. */
      insertEquation: (latex: string) => ReturnType;
    };
  }
}

/** Renders LaTeX into an element. Bad LaTeX is shown in red by KaTeX instead of throwing. */
export function renderLatex(latex: string, element: HTMLElement): void {
  try {
    katex.render(latex, element, { throwOnError: false, displayMode: false });
  } catch {
    // KaTeX can still throw for input that is not a string. Show the source text.
    element.textContent = latex;
  }
}

/**
 * Inline math. The node only stores the LaTeX source and draws it with KaTeX
 * (open source), so no paid TipTap math extension is needed.
 */
export const Equation = Node.create({
  name: "equation",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-latex") ?? "",
        renderHTML: (attributes) => ({ "data-latex": attributes.latex }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-latex]" }];
  },

  // Used for copy and paste. On screen the node view below draws the equation.
  renderHTML({ node, HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { class: "ed-equation" }), String(node.attrs.latex)];
  },

  // Read Aloud, word count and find use the plain text of the document.
  renderText({ node }) {
    return String(node.attrs.latex);
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("span");
      dom.className = "ed-equation";
      dom.setAttribute("data-latex", String(node.attrs.latex));
      dom.setAttribute("role", "math");
      dom.setAttribute("aria-label", `Equation: ${node.attrs.latex}`);
      renderLatex(String(node.attrs.latex), dom);
      return { dom };
    };
  },

  addCommands() {
    return {
      insertEquation:
        (latex) =>
        ({ chain }) =>
          chain()
            .insertContent([{ type: this.name, attrs: { latex } }, { type: "text", text: " " }])
            .run(),
    };
  },
});
