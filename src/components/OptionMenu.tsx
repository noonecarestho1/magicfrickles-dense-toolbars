import { Check } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { getEditor, useEditorTick } from "../editor/editorRef";
import { useUiStore } from "../state/store";
import { getTool } from "../tools/catalog";
import { runToolOption } from "../tools/runTool";
import type { AnchorPoint } from "../tools/types";

/**
 * Small menu for tools that need a choice (Styles, Font size, Text color, ...).
 * runTool opens it at the clicked button. Options with a color show as a grid of swatches.
 */
export function OptionMenu() {
  const optionMenu = useUiStore((state) => state.optionMenu);
  const closeOptionMenu = useUiStore((state) => state.closeOptionMenu);
  const editor = useEditorTick();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<AnchorPoint | null>(null);

  // Keep the menu inside the window, then focus the chosen option (or the first one).
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!optionMenu || !menu) {
      setPosition(null);
      return;
    }
    const rect = menu.getBoundingClientRect();
    setPosition({
      x: Math.max(8, Math.min(optionMenu.anchor.x, window.innerWidth - rect.width - 8)),
      y: Math.max(8, Math.min(optionMenu.anchor.y, window.innerHeight - rect.height - 8)),
    });
    const first =
      menu.querySelector<HTMLElement>('[aria-checked="true"]') ??
      menu.querySelector<HTMLElement>("[data-option]");
    first?.focus({ preventScroll: true });
  }, [optionMenu]);

  // Close on a click outside or when the window changes size.
  useEffect(() => {
    if (!optionMenu) return;
    function onMouseDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) closeOptionMenu();
    }
    // Wait one tick, so the click that opened the menu does not close it again.
    const timer = window.setTimeout(() => document.addEventListener("mousedown", onMouseDown, true), 0);
    window.addEventListener("resize", closeOptionMenu);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", onMouseDown, true);
      window.removeEventListener("resize", closeOptionMenu);
    };
  }, [optionMenu, closeOptionMenu]);

  const tool = optionMenu ? getTool(optionMenu.toolId) : undefined;
  if (!optionMenu || !tool?.options) return null;

  const swatches = tool.options.filter((option) => option.swatch);
  const plain = tool.options.filter((option) => !option.swatch);

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      closeOptionMenu();
      // Back to the document, where the selection still is.
      getEditor()?.commands.focus();
      return;
    }
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[data-option]") ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % items.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    if (next >= 0) {
      event.preventDefault();
      items[next]?.focus();
    }
  }

  return (
    <div
      ref={menuRef}
      className="option-menu"
      role="menu"
      aria-label={tool.label}
      style={{
        left: position?.x ?? optionMenu.anchor.x,
        top: position?.y ?? optionMenu.anchor.y,
        // Hidden for the one frame it takes to measure and clamp the position.
        visibility: position ? "visible" : "hidden",
      }}
      // Keep the text selection in the document while choosing.
      onMouseDown={(event) => event.preventDefault()}
      onKeyDown={onKeyDown}
    >
      <div className="pop-header">
        <span>{tool.label.toUpperCase()}</span>
      </div>

      {swatches.length > 0 && (
        <div className="option-swatches">
          {swatches.map((option) => {
            const active = Boolean(editor && option.isActive?.(editor));
            return (
              <button
                key={option.id}
                type="button"
                data-option
                role="menuitemradio"
                aria-checked={active}
                aria-label={option.label}
                title={option.label}
                className={active ? "option-swatch is-active" : "option-swatch"}
                style={{ backgroundColor: option.swatch }}
                onClick={() => runToolOption(tool.id, option.id)}
              >
                {active && <Check size={14} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}

      {plain.map((option) => {
        const active = Boolean(editor && option.isActive?.(editor));
        return (
          <button
            key={option.id}
            type="button"
            data-option
            role="menuitemradio"
            aria-checked={active}
            className={active ? "option-item is-active" : "option-item"}
            onClick={() => runToolOption(tool.id, option.id)}
          >
            <span className="option-check" aria-hidden="true">
              {active && <Check size={14} />}
            </span>
            <span style={option.previewStyle}>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
