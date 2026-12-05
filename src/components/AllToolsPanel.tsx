import { useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from "react";
import { useCurrentLayout, useUiStore } from "../state/store";
import { TOOLS } from "../tools/catalog";
import { groupTools } from "../tools/groups";
import { runTool } from "../tools/runTool";
import { CATEGORIES } from "../tools/types";
import type { Tool } from "../tools/types";
import { ToolRow } from "./ToolRow";

/**
 * Every tool of the app, grouped by category and sorted A to Z inside each group.
 * Opens under the All tools button. A tab name opens it filtered to that category.
 */
export function AllToolsPanel() {
  const category = useUiStore((state) => state.allToolsCategory);
  const closeAllTools = useUiStore((state) => state.closeAllTools);
  const openAllTools = useUiStore((state) => state.openAllTools);
  const layout = useCurrentLayout();
  const panelRef = useRef<HTMLDivElement>(null);

  const shownCategories = category ? [category] : CATEGORIES;
  // Each category is split into its groups (Home: Font, Paragraph, Styles, ...).
  const sections = shownCategories.map((name) => ({ name, groups: groupTools(name, TOOLS) }));

  function rows(): HTMLElement[] {
    return Array.from(panelRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? []);
  }

  // Move focus into the panel when it opens or changes category.
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.scrollTop = 0;
    (panel.querySelector<HTMLElement>("[data-row]") ?? panel).focus();
  }, [category]);

  // A click anywhere else closes the panel. The buttons that open it handle their own clicks.
  useEffect(() => {
    function onMouseDown(event: globalThis.MouseEvent) {
      const target = event.target as Element;
      if (panelRef.current?.contains(target)) return;
      if (target.closest?.("[data-alltools-trigger], .tool-menu")) return;
      closeAllTools();
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [closeAllTools]);

  function closeAndReturnFocus() {
    closeAllTools();
    document.querySelector<HTMLElement>(".alltools-btn")?.focus();
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      closeAndReturnFocus();
      return;
    }
    const list = rows();
    const index = list.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (event.key === "ArrowDown") next = Math.min(index + 1, list.length - 1);
    else if (event.key === "ArrowUp") next = Math.max(index - 1, 0);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = list.length - 1;
    if (next >= 0) {
      event.preventDefault();
      list[next]?.focus();
    }
  }

  function run(event: MouseEvent<HTMLButtonElement>, tool: Tool) {
    // Close first, then run, so a tool with options opens its menu where the row was.
    const rect = event.currentTarget.getBoundingClientRect();
    closeAllTools();
    runTool(tool.id, { source: "all-tools", anchor: { x: rect.left, y: rect.top } });
  }

  return (
    <div
      ref={panelRef}
      className="alltools-panel"
      role="dialog"
      aria-label={category ? `All tools in ${category}` : "All tools"}
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <div className="pop-header">
        <span>{category ? `ALL TOOLS · ${category.toUpperCase()}` : "ALL TOOLS · BY TAB AND GROUP"}</span>
        {category && (
          <button
            type="button"
            className="pop-header-link"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => openAllTools(null)}
          >
            Show all tools
          </button>
        )}
      </div>

      {sections.map((section) => (
        <section key={section.name} aria-label={section.name}>
          {!category && <h3 className="alltools-heading">{section.name}</h3>}
          {section.groups.length === 0 && <p className="pop-note">No tools in this category yet.</p>}
          {section.groups.map((group) => (
            <div key={group.name ?? "other"} role="group" aria-label={group.name ?? section.name}>
              {group.name && <h4 className="alltools-subheading">{group.name}</h4>}
              {group.tools.map((tool) => (
                <ToolRow key={tool.id} tool={tool} isPinned={layout.pinned.includes(tool.id)} onRun={run} />
              ))}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
