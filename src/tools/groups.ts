import type { Tool, ToolCategory } from "./types";

/**
 * The groups inside each tab, in the order they are shown.
 * The names follow the groups people already know from Word's ribbon
 * (Font, Paragraph, Styles, ...), so a tool is where they expect it.
 */
export const GROUP_ORDER: Record<ToolCategory, string[]> = {
  Home: ["Font", "Paragraph", "Styles", "Editing", "Voice"],
  Insert: ["Tables", "Illustrations", "Links", "Symbols"],
  Layout: ["Paragraph", "Page setup"],
  References: ["Table of contents", "Footnotes"],
  Review: ["Comments", "Protect", "Proofing"],
  View: ["Zoom", "Show"],
};

export type ToolGroup = { name: string | null; tools: Tool[] };

/**
 * Splits the tools of one category under their group headings,
 * in GROUP_ORDER, A to Z inside each group. Tools without a group come last.
 */
export function groupTools(category: ToolCategory, tools: Tool[]): ToolGroup[] {
  const inCategory = tools.filter((tool) => tool.category === category);
  const names: (string | null)[] = [...GROUP_ORDER[category]];
  for (const tool of inCategory) {
    const name = tool.group ?? null;
    if (!names.includes(name)) names.push(name);
  }
  return names
    .map((name) => ({
      name,
      tools: inCategory
        .filter((tool) => (tool.group ?? null) === name)
        .sort((a, b) => a.label.localeCompare(b.label)),
    }))
    .filter((group) => group.tools.length > 0);
}

/** "Home · Font", used where a tool is shown outside its tab (search results). */
export function toolLocation(tool: Tool): string {
  return tool.group ? `${tool.category} · ${tool.group}` : tool.category;
}
