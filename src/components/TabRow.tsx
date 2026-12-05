import { useEffect, useRef, useState } from "react";
import { resetDemo, useUiStore } from "../state/store";
import { CATEGORIES } from "../tools/types";
import type { ToolCategory } from "../tools/types";

type OpenMenu = "file" | "help" | null;

/**
 * Tab names under the title bar. There is no ribbon behind them:
 * a category tab opens the All Tools panel filtered to that category.
 */
export function TabRow() {
  const allToolsOpen = useUiStore((state) => state.allToolsOpen);
  const allToolsCategory = useUiStore((state) => state.allToolsCategory);
  const [menu, setMenu] = useState<OpenMenu>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const rowRef = useRef<HTMLElement>(null);

  // With All Tools closed, Home is the resting active tab, as in the Figma prototype.
  const activeTab: ToolCategory = allToolsOpen && allToolsCategory ? allToolsCategory : "Home";

  // File and Help popovers close on a click outside and on Escape.
  useEffect(() => {
    if (!menu) return;
    function onMouseDown(event: MouseEvent) {
      if (!(event.target as Element).closest?.(".tab-wrap")) setMenu(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenu(null);
        rowRef.current?.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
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
    setMenu(menu === name ? null : name);
  }

  function onCategoryTab(category: ToolCategory) {
    const ui = useUiStore.getState();
    setMenu(null);
    // A second click on the open tab closes the panel again.
    if (ui.allToolsOpen && ui.allToolsCategory === category) ui.closeAllTools();
    else ui.openAllTools(category);
  }

  return (
    <nav ref={rowRef} className="tabrow" aria-label="Document tabs">
      <div className="tab-wrap">
        <button
          type="button"
          className="tab"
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
        const isActive = category === activeTab;
        return (
          <button
            key={category}
            type="button"
            data-alltools-trigger
            data-label={category}
            className={isActive ? "tab is-active" : "tab"}
            aria-pressed={allToolsOpen && allToolsCategory === category}
            title={`Show ${category} tools`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onCategoryTab(category)}
          >
            {category}
          </button>
        );
      })}

      <div className="tab-wrap">
        <button
          type="button"
          className="tab"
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
            </ul>
          </div>
        )}
      </div>
    </nav>
  );
}
