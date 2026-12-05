import { Pin, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { mostUsed, searchTools } from "../state/search";
import { useCurrentLayout, useToolbarStore } from "../state/store";
import { TOOLS } from "../tools/catalog";
import { toolLocation } from "../tools/groups";
import { runTool } from "../tools/runTool";
import type { Tool } from "../tools/types";
import { openToolMenu } from "./ToolContextMenu";

/**
 * "Find a tool" box. Typos still match (Fuse.js in state/search.ts),
 * and the header says so when the match was corrected.
 */
export function CommandSearch() {
  const layout = useCurrentLayout();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const typed = query.trim();
  const search = typed ? searchTools(typed, TOOLS) : null;
  const results: Tool[] = search ? search.results : mostUsed(layout.usage, TOOLS, 5);
  const highlighted = Math.min(activeIndex, Math.max(results.length - 1, 0));

  let header = "MOST USED";
  if (search) {
    header = search.correctedTo
      ? `SHOWING "${search.correctedTo.toUpperCase()}" · YOU TYPED "${typed.toUpperCase()}"`
      : "RESULTS";
  }

  // Ctrl + / (Cmd + / on a Mac) focuses the box from anywhere, also from inside the document.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && (event.key === "/" || event.code === "Slash")) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  function close() {
    setOpen(false);
    setActiveIndex(0);
  }

  function run(tool: Tool) {
    // The option menu (if the tool has one) opens under the search box.
    const rect = inputRef.current?.getBoundingClientRect();
    setQuery("");
    close();
    inputRef.current?.blur();
    runTool(tool.id, {
      source: "search",
      anchor: rect ? { x: rect.left, y: rect.bottom + 6 } : null,
    });
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (results.length > 0) setActiveIndex((highlighted + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (results.length > 0) setActiveIndex((highlighted - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const tool = results[highlighted];
      if (open && tool) run(tool);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setQuery("");
      close();
      inputRef.current?.blur();
    }
  }

  const optionId = (index: number) => `${listId}-option-${index}`;

  return (
    <div
      ref={wrapRef}
      className="search"
      // Close when focus leaves the box and its dropdown (Tab away or a click elsewhere).
      onBlur={(event) => {
        if (!wrapRef.current?.contains(event.relatedTarget as Node | null)) close();
      }}
    >
      <Search className="search-icon" size={16} aria-hidden="true" />
      <input
        ref={inputRef}
        className="search-input"
        type="text"
        role="combobox"
        aria-label="Find a tool"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results.length > 0 ? optionId(highlighted) : undefined}
        placeholder="Find a tool (Ctrl + /)"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />

      {open && (
        <div className="search-pop">
          {(search || results.length > 0) && (
            <div className="pop-header">
              <span>{header}</span>
            </div>
          )}
          <div id={listId} role="listbox" aria-label={header}>
            {results.map((tool, index) => {
              const Icon = tool.icon;
              const isPinned = layout.pinned.includes(tool.id);
              return (
                <div
                  key={tool.id}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === highlighted}
                  className={index === highlighted ? "search-row is-highlighted" : "search-row"}
                  // Keep focus in the box and the selection in the document.
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => run(tool)}
                  onContextMenu={(event) => openToolMenu(event, tool.id)}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span className="search-name">{tool.label}</span>
                  <span className="search-category">
                    <span className="sr-only">in </span>
                    {toolLocation(tool)}
                  </span>
                  <button
                    type="button"
                    className={isPinned ? "row-pin is-pinned" : "row-pin"}
                    aria-disabled={isPinned}
                    aria-label={isPinned ? `${tool.label} is pinned` : `Pin ${tool.label} to toolbar`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => {
                      // Pin only. Do not run the tool of this row.
                      event.stopPropagation();
                      if (!isPinned) useToolbarStore.getState().pinTool(tool.id);
                    }}
                  >
                    <Pin size={12} aria-hidden="true" fill={isPinned ? "currentColor" : "none"} />
                    {isPinned ? "Pinned" : "Pin"}
                  </button>
                </div>
              );
            })}
          </div>
          {results.length === 0 && (
            <p className="pop-note" role="status">
              {search
                ? "No tools match. Try another word or open All tools."
                : "Type to find any tool. Typos are fine."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
