import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { layoutInitial } from "../state/layouts";
import { useCurrentLayout } from "../state/store";
import { LayoutMenu } from "./LayoutMenu";

/** Round initial + layout name. Opens the list of layouts (toolbars saved by task). */
export function LayoutChip() {
  const layout = useCurrentLayout();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // A click outside the chip and its menu closes the menu.
  useEffect(() => {
    if (!open) return;
    function onMouseDown(event: MouseEvent) {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [open]);

  function close(returnFocus: boolean) {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }

  return (
    <div ref={wrapRef} className="layout-wrap">
      <button
        ref={buttonRef}
        type="button"
        className={open ? "layout-chip is-open" : "layout-chip"}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Layout: ${layout.name}. Switch, rename or add a layout`}
        title="Layouts"
        onClick={() => setOpen(!open)}
      >
        <span className="layout-avatar" aria-hidden="true">
          {layoutInitial(layout.name)}
        </span>
        <span className="layout-chip-name">{layout.name}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && <LayoutMenu onClose={close} />}
    </div>
  );
}
