import { ArrowLeftToLine, EyeOff, Pin, PinOff } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import { create } from "zustand";
import { useCurrentLayout, useToolbarStore } from "../state/store";
import { getTool } from "../tools/catalog";
import type { AnchorPoint } from "../tools/types";

/* Which tool the menu is open for. Kept in a tiny store so any tool button, row or result can open it. */
type MenuTarget = { toolId: string; point: AnchorPoint; returnFocus: HTMLElement | null };
type MenuStore = { target: MenuTarget | null; open: (target: MenuTarget) => void; close: () => void };

const useMenuStore = create<MenuStore>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
}));

/**
 * Use as the `onContextMenu` handler of anything that shows a tool.
 * Works for right click and for the keyboard (Shift + F10 or the context menu key).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function openToolMenu(event: ReactMouseEvent<HTMLElement>, toolId: string): void {
  event.preventDefault();
  const element = event.currentTarget;
  const rect = element.getBoundingClientRect();
  // Keyboard opened menus report no pointer position, so open under the element instead.
  const fromKeyboard = event.clientX === 0 && event.clientY === 0;
  const point = fromKeyboard
    ? { x: rect.left + 8, y: rect.bottom + 2 }
    : { x: event.clientX, y: event.clientY };
  useMenuStore.getState().open({ toolId, point, returnFocus: element });
}

type MenuItem = { id: string; label: string; icon: LucideIcon; run: () => void };

/** Right click menu for a tool: pin, unpin, hide. Rendered once at the app root. */
export function ToolContextMenu() {
  const target = useMenuStore((state) => state.target);
  const close = useMenuStore((state) => state.close);
  const layout = useCurrentLayout();
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<AnchorPoint | null>(null);

  // Keep the menu inside the window, then move focus to its first item.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!target || !menu) {
      setPosition(null);
      return;
    }
    const rect = menu.getBoundingClientRect();
    setPosition({
      x: Math.max(8, Math.min(target.point.x, window.innerWidth - rect.width - 8)),
      y: Math.max(8, Math.min(target.point.y, window.innerHeight - rect.height - 8)),
    });
    menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [target]);

  // Close on a click outside, on scroll and when the window changes size.
  useEffect(() => {
    if (!target) return;
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("mousedown", onPointerDown, true);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      document.removeEventListener("mousedown", onPointerDown, true);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  }, [target, close]);

  const tool = target ? getTool(target.toolId) : undefined;
  if (!target || !tool) return null;

  // The items depend on where the tool lives in the current layout.
  const toolbar = useToolbarStore.getState();
  const pinnedIndex = layout.pinned.indexOf(tool.id);
  const items: MenuItem[] = [];
  if (pinnedIndex >= 0) {
    items.push({ id: "unpin", label: "Unpin", icon: PinOff, run: () => toolbar.unpinTool(tool.id) });
    if (pinnedIndex > 0) {
      items.push({
        id: "front",
        label: "Move to front",
        icon: ArrowLeftToLine,
        run: () => toolbar.reorderPinned(pinnedIndex, 0),
      });
    }
  } else {
    items.push({ id: "pin", label: "Pin to toolbar", icon: Pin, run: () => toolbar.pinTool(tool.id) });
    if (layout.adaptive.includes(tool.id)) {
      items.push({
        id: "hide",
        label: "Hide from toolbar",
        icon: EyeOff,
        run: () => toolbar.hideTool(tool.id),
      });
    }
  }

  function closeAndReturnFocus() {
    const element = target?.returnFocus;
    close();
    if (element?.isConnected) element.focus();
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
    const index = buttons.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (event.key === "ArrowDown") next = (index + 1) % buttons.length;
    else if (event.key === "ArrowUp") next = (index - 1 + buttons.length) % buttons.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = buttons.length - 1;
    else if (event.key === "Escape" || event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      closeAndReturnFocus();
      return;
    }
    if (next >= 0) {
      event.preventDefault();
      buttons[next]?.focus();
    }
  }

  return (
    <div
      ref={menuRef}
      className="tool-menu"
      role="menu"
      aria-label={`${tool.label} options`}
      style={{
        left: position?.x ?? target.point.x,
        top: position?.y ?? target.point.y,
        // Hidden for the one frame it takes to measure and clamp the position.
        visibility: position ? "visible" : "hidden",
      }}
      onKeyDown={onKeyDown}
      onContextMenu={(event) => event.preventDefault()}
    >
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="menuitem"
          className="tool-menu-item"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            close();
            item.run();
          }}
        >
          <item.icon size={16} aria-hidden="true" />
          {item.label}
        </button>
      ))}
    </div>
  );
}
