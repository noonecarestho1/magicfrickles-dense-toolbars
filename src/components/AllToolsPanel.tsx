import { Pin } from "lucide-react";
import { useEffect, useRef } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from "react";
import { useCurrentLayout, useToolbarStore, useUiStore } from "../state/store";
import { TOOLS } from "../tools/catalog";
import { runTool } from "../tools/runTool";
import { CATEGORIES } from "../tools/types";
import type { Tool } from "../tools/types";
import { openToolMenu } from "./ToolContextMenu";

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
  const groups = shownCategories.map((name) => ({
    name,
    tools: TOOLS.filter((tool) => tool.category === name).sort((a, b) => a.label.localeCompare(b.label)),
  }));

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

  function togglePin(tool: Tool, isPinned: boolean) {
    const toolbar = useToolbarStore.getState();
    if (isPinned) toolbar.unpinTool(tool.id);
    else toolbar.pinTool(tool.id);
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
        <span>{category ? `ALL TOOLS · ${category.toUpperCase()}` : "ALL TOOLS · BY CATEGORY · A TO Z"}</span>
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

      {groups.map((group) => (
        <section key={group.name} aria-label={group.name}>
          {!category && <h3 className="alltools-heading">{group.name}</h3>}
          {group.tools.length === 0 && <p className="pop-note">No tools in this category yet.</p>}
          {group.tools.map((tool) => {
            const isPinned = layout.pinned.includes(tool.id);
            const Icon = tool.icon;
            return (
              <div key={tool.id} className="alltools-row">
                <button
                  type="button"
                  data-row
                  className="alltools-run"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={(event) => run(event, tool)}
                  onContextMenu={(event) => openToolMenu(event, tool.id)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span className="alltools-name">{tool.label}</span>
                </button>
                <button
                  type="button"
                  className={isPinned ? "row-pin is-pinned" : "row-pin"}
                  aria-pressed={isPinned}
                  aria-label={isPinned ? `Unpin ${tool.label}` : `Pin ${tool.label} to toolbar`}
                  title={isPinned ? "Pinned. Click to unpin" : "Pin to toolbar"}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => togglePin(tool, isPinned)}
                >
                  <Pin size={12} aria-hidden="true" fill={isPinned ? "currentColor" : "none"} />
                  {isPinned ? "Pinned" : "Pin"}
                </button>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
