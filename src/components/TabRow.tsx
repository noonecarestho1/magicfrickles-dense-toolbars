import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent } from "react";
import { sampleDocument } from "../data/sampleDocument";
import { getEditor } from "../editor/editorRef";
import { resetDemo, useCurrentLayout, useUiStore } from "../state/store";
import { TOOLS } from "../tools/catalog";
import { runTool } from "../tools/runTool";
import { CATEGORIES } from "../tools/types";
import type { Tool, ToolCategory } from "../tools/types";
import { ToolRow } from "./ToolRow";

type OpenMenu = "file" | "help" | ToolCategory | null;

/**
 * Splits a tab's tools under their group headings (Home: Text, Paragraph, Tools),
 * in catalog order, A to Z inside each group. Tabs without groups get one plain list.
 */
function groupTools(tools: Tool[]): { name: string | null; tools: Tool[] }[] {
  const groups: { name: string | null; tools: Tool[] }[] = [];
  for (const tool of tools) {
    const name = tool.group ?? null;
    let group = groups.find((candidate) => candidate.name === name);
    if (!group) {
      group = { name, tools: [] };
      groups.push(group);
    }
    group.tools.push(tool);
  }
  groups.forEach((group) => group.tools.sort((a, b) => a.label.localeCompare(b.label)));
  return groups;
}

/**
 * Tab names under the title bar. There is no ribbon behind them:
 * each tab opens a menu right under its name with every tool of that category.
 * The tools come from the catalog and run through runTool, so a use from here
 * counts toward the adaptive zone like a use from anywhere else.
 */
export function TabRow() {
  const [menu, setMenu] = useState<OpenMenu>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const rowRef = useRef<HTMLElement>(null);
  const layout = useCurrentLayout();

  // Menus close on a click outside and on Escape.
  useEffect(() => {
    if (!menu) return;
    function onMouseDown(event: globalThis.MouseEvent) {
      // The right click menu of a tool row is drawn outside the tab row.
      if (!(event.target as Element).closest?.(".tab-wrap, .tool-menu")) setMenu(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        const opener = rowRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]');
        setMenu(null);
        opener?.focus();
      }
    }
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menu]);

  function toggleMenu(name: Exclude<OpenMenu, null>) {
    setConfirmReset(false);
    useUiStore.getState().closeAllTools();
    setMenu(menu === name ? null : name);
  }

  function runFromMenu(event: MouseEvent<HTMLButtonElement>, tool: Tool) {
    // Close first, then run, so a tool with options opens its menu where the row was.
    const rect = event.currentTarget.getBoundingClientRect();
    setMenu(null);
    runTool(tool.id, { source: "all-tools", anchor: { x: rect.left, y: rect.top } });
  }

  // Arrow keys move between the rows of an open tool menu.
  function onMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const rows = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-row]"));
    const index = rows.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (event.key === "ArrowDown") next = Math.min(index + 1, rows.length - 1);
    else if (event.key === "ArrowUp") next = Math.max(index - 1, 0);
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = rows.length - 1;
    if (next >= 0) {
      event.preventDefault();
      rows[next]?.focus();
    }
  }

  /** Replaces the whole document. Not allowed while the document is protected. */
  function replaceDocument(content: typeof sampleDocument | string, message: string) {
    const ui = useUiStore.getState();
    const editor = getEditor();
    setMenu(null);
    if (!editor) return;
    if (ui.isProtected) {
      ui.showToast({ message: "This document is protected. Choose Stop Protection first.", tone: "warning" });
      return;
    }
    editor.chain().focus().setContent(content).run();
    ui.showToast({
      message,
      tone: "success",
      actions: [{ label: "Undo", onClick: () => editor.chain().focus().undo().run() }, { label: "OK" }],
    });
  }

  function printDocument() {
    setMenu(null);
    // Wait for the menu to close so it is not part of the printout.
    window.setTimeout(() => window.print(), 50);
  }

  return (
    <nav ref={rowRef} className="tabrow" aria-label="Document tabs">
      <div className="tab-wrap">
        <button
          type="button"
          className={menu === "file" ? "tab is-active" : "tab"}
          aria-haspopup="menu"
          aria-expanded={menu === "file"}
          onClick={() => toggleMenu("file")}
        >
          File
        </button>
        {menu === "file" && (
          <div className="tab-pop" role="menu" aria-label="File">
            <button
              type="button"
              role="menuitem"
              className="tab-pop-item"
              onClick={() => replaceDocument("<p></p>", "Started a blank document.")}
            >
              New blank document
            </button>
            <button
              type="button"
              role="menuitem"
              className="tab-pop-item"
              onClick={() => replaceDocument(sampleDocument, "Sample document restored.")}
            >
              Open the sample document
            </button>
            <button type="button" role="menuitem" className="tab-pop-item" onClick={printDocument}>
              Print
            </button>
            <div className="tab-pop-divider" role="separator" />
            <button
              type="button"
              role="menuitem"
              className={confirmReset ? "tab-pop-item is-danger" : "tab-pop-item"}
              // The first click asks, the second click clears the saved data and reloads.
              onClick={() => (confirmReset ? resetDemo() : setConfirmReset(true))}
            >
              {confirmReset ? "Click again to clear everything and reload" : "Reset demo (clear saved data)"}
            </button>
            <p className="tab-pop-note">Autosaved in this browser</p>
          </div>
        )}
      </div>

      {CATEGORIES.map((category) => {
        const isOpen = menu === category;
        // With no menu open, Home is the resting active tab, as in the Figma prototype.
        const isActive = isOpen || (menu === null && category === "Home");
        const tools = TOOLS.filter((tool) => tool.category === category);
        return (
          <div key={category} className="tab-wrap">
            <button
              type="button"
              data-label={category}
              className={isActive ? "tab is-active" : "tab"}
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              title={`Show ${category} tools`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => toggleMenu(category)}
            >
              {category}
            </button>
            {isOpen && (
              <div
                className="tab-pop tab-pop--tools"
                role="dialog"
                aria-label={`${category} tools`}
                onKeyDown={onMenuKeyDown}
              >
                <div className="pop-header">
                  <span>{`${category.toUpperCase()} TOOLS`}</span>
                </div>
                {tools.length === 0 && <p className="pop-note">No tools in this category yet.</p>}
                {groupTools(tools).map((group) => (
                  <section key={group.name ?? "all"} aria-label={group.name ?? category}>
                    {group.name && <h3 className="alltools-heading">{group.name}</h3>}
                    {group.tools.map((tool) => (
                      <ToolRow
                        key={tool.id}
                        tool={tool}
                        isPinned={layout.pinned.includes(tool.id)}
                        onRun={runFromMenu}
                      />
                    ))}
                  </section>
                ))}
              </div>
            )}
          </div>
        );
      })}

      <div className="tab-wrap">
        <button
          type="button"
          className={menu === "help" ? "tab is-active" : "tab"}
          aria-haspopup="dialog"
          aria-expanded={menu === "help"}
          onClick={() => toggleMenu("help")}
        >
          Help
        </button>
        {menu === "help" && (
          <div className="tab-pop tab-pop--help" role="dialog" aria-label="Help">
            <p className="tab-pop-title">Shortcuts</p>
            <ul className="help-list">
              <li>
                <kbd>Ctrl</kbd> + <kbd>/</kbd> <span>Find a tool by name. Typos are fine.</span>
              </li>
              <li>
                <kbd>Right click</kbd> <span>a tool to pin, unpin or hide it.</span>
              </li>
              <li>
                <kbd>Drag</kbd> <span>pinned tools to reorder them.</span>
              </li>
              <li>
                <kbd>Space</kbd> <span>on a grip, then arrow keys, to reorder with the keyboard.</span>
              </li>
              <li>
                <kbd>Shift</kbd> + <kbd>F10</kbd> <span>opens the same menu as right click.</span>
              </li>
              <li>
                <kbd>Ctrl</kbd> + <kbd>F</kbd> <span>Find and replace.</span>
              </li>
              <li>
                <kbd>Ctrl</kbd> + <kbd>K</kbd> <span>Add a link to the selected text.</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
}
