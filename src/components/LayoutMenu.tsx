import { Pencil, Plus } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import { layoutInitial, validateLayoutName } from "../state/layouts";
import { useCurrentLayout, useToolbarStore } from "../state/store";
import { MAX_LAYOUTS } from "../state/types";
import type { NameValidation } from "../state/types";

type Props = {
  /** Closes the menu. Pass true to put keyboard focus back on the chip. */
  onClose: (returnFocus: boolean) => void;
};

type Mode = "list" | "rename" | "create";

/** Menu under the layout chip: switch layouts, rename any of them, or add a new one. */
export function LayoutMenu({ onClose }: Props) {
  const layouts = useToolbarStore((state) => state.layouts);
  const current = useCurrentLayout();
  const [mode, setMode] = useState<Mode>("list");
  // Which layout is being renamed. Any layout can be renamed without switching to it first.
  const [renamingId, setRenamingId] = useState<string | null>(null);

  function startRename(layoutId: string) {
    setRenamingId(layoutId);
    setMode("rename");
  }
  const menuRef = useRef<HTMLDivElement>(null);
  const atLimit = layouts.length >= MAX_LAYOUTS;

  // Focus the first control when the menu opens or returns to the list.
  useEffect(() => {
    if (mode === "list") menuRef.current?.querySelector<HTMLElement>("[data-menu-row]")?.focus();
  }, [mode]);

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose(true);
      return;
    }
    if (mode !== "list") return;
    const rows = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[data-menu-row]") ?? []);
    const index = rows.indexOf(document.activeElement as HTMLElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      rows[Math.min(index + 1, rows.length - 1)]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      rows[Math.max(index - 1, 0)]?.focus();
    }
  }

  function switchTo(layoutId: string) {
    // The store swaps both zones and shows the toast with "Switch back".
    useToolbarStore.getState().switchLayout(layoutId);
    onClose(true);
  }

  return (
    <div ref={menuRef} className="layout-menu" role="dialog" aria-label="Layouts" onKeyDown={onKeyDown}>
      <div className="pop-header">
        <span>
          {mode === "rename"
            ? "RENAME LAYOUT · NAME IT AFTER THE TASK"
            : mode === "create"
              ? "NEW LAYOUT · NAME IT AFTER THE TASK"
              : "LAYOUTS · NAMED BY TASK"}
        </span>
      </div>

      <ul className="layout-list">
        {layouts.map((layout) => {
          const isCurrent = layout.id === current.id;
          if (layout.id === renamingId && mode === "rename") {
            return (
              <li key={layout.id}>
                <NameField
                  label={`New name for ${layout.name}`}
                  initialValue={layout.name}
                  validate={(name) => validateLayoutName(name, layouts, layout.id)}
                  commit={(name) => useToolbarStore.getState().renameLayout(layout.id, name)}
                  onDone={() => setMode("list")}
                />
              </li>
            );
          }
          if (isCurrent) {
            return (
              <li key={layout.id} className="layout-row is-current">
                <span className="layout-avatar" aria-hidden="true">
                  {layoutInitial(layout.name)}
                </span>
                <span className="layout-row-name">{layout.name}</span>
                <span className="layout-current">current</span>
                <button
                  type="button"
                  data-menu-row
                  className="layout-rename"
                  aria-label={`Rename ${layout.name}`}
                  onClick={() => startRename(layout.id)}
                >
                  <Pencil size={12} aria-hidden="true" />
                  Rename
                </button>
              </li>
            );
          }
          return (
            <li key={layout.id} className="layout-row-wrap">
              <button
                type="button"
                data-menu-row
                className="layout-row layout-row--button"
                aria-label={`Switch to ${layout.name}`}
                onClick={() => switchTo(layout.id)}
              >
                <span className="layout-avatar layout-avatar--other" aria-hidden="true">
                  {layoutInitial(layout.name)}
                </span>
                <span className="layout-row-name">{layout.name}</span>
              </button>
              <button
                type="button"
                data-menu-row
                className="layout-rename"
                aria-label={`Rename ${layout.name}`}
                onClick={() => startRename(layout.id)}
              >
                <Pencil size={12} aria-hidden="true" />
                Rename
              </button>
            </li>
          );
        })}
      </ul>

      <div className="layout-new">
        {mode === "create" ? (
          <NameField
            label="Name of the new layout"
            initialValue=""
            validate={(name) => validateLayoutName(name, layouts)}
            commit={(name) => useToolbarStore.getState().createLayout(name)}
            // The new layout becomes the current one, so the menu can close.
            onDone={(saved) => (saved ? onClose(true) : setMode("list"))}
          />
        ) : (
          <button
            type="button"
            data-menu-row
            className="layout-row layout-row--button layout-row--new"
            disabled={atLimit}
            onClick={() => setMode("create")}
          >
            <Plus size={16} aria-hidden="true" />
            New layout for another task
          </button>
        )}
        {atLimit && mode !== "create" && (
          <p className="pop-note">You have {MAX_LAYOUTS} layouts, which is the most this app keeps.</p>
        )}
      </div>
    </div>
  );
}

type NameFieldProps = {
  label: string;
  initialValue: string;
  /** Checks the name without saving (used while typing). */
  validate: (name: string) => NameValidation;
  /** Saves through the store, which checks the name again and saves only when it is ok. */
  commit: (name: string) => NameValidation;
  /** Called with true after a save and with false after Cancel or Escape. */
  onDone: (saved: boolean) => void;
};

/** Inline text field used for both Rename and New layout, with the error shown right under it. */
function NameField({ label, initialValue, validate, commit, onDone }: NameFieldProps) {
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  // Start with the text selected, so typing replaces the old name.
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const result = commit(value);
    if (result.ok) {
      onDone(true);
      return;
    }
    // Not saved: say why and keep the cursor in the field.
    setError(result.error);
    inputRef.current?.focus();
  }

  function onChange(next: string) {
    setValue(next);
    // Check while typing, but do not complain about an empty field before the first Save.
    const result = validate(next);
    setError(result.ok || next.trim() === "" ? null : result.error);
  }

  return (
    <form className="layout-form" onSubmit={onSubmit} noValidate>
      <div className={error ? "layout-field is-invalid" : "layout-field"}>
        <span className="layout-avatar" aria-hidden="true">
          {layoutInitial(value)}
        </span>
        <input
          ref={inputRef}
          className="layout-input"
          type="text"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          placeholder="Name it after the task"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              // Cancel the edit only. The menu stays open.
              event.preventDefault();
              event.stopPropagation();
              onDone(false);
            }
          }}
        />
        <button type="submit" className="layout-save">
          Save
        </button>
        <button type="button" className="layout-cancel" onClick={() => onDone(false)}>
          Cancel
        </button>
      </div>
      {error && (
        <p id={errorId} className="layout-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
