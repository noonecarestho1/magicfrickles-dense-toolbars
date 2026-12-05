import { Pin } from "lucide-react";
import type { MouseEvent } from "react";
import { useToolbarStore } from "../state/store";
import type { Tool } from "../tools/types";
import { openToolMenu } from "./ToolContextMenu";

type ToolRowProps = {
  tool: Tool;
  isPinned: boolean;
  /** Runs the tool. The row passes its own click event so menus can open where the row was. */
  onRun: (event: MouseEvent<HTMLButtonElement>, tool: Tool) => void;
};

/**
 * One tool in a list: icon, label and a pin action.
 * Used by the All tools panel and by the menus under the tab names.
 */
export function ToolRow({ tool, isPinned, onRun }: ToolRowProps) {
  const Icon = tool.icon;

  function togglePin() {
    const toolbar = useToolbarStore.getState();
    if (isPinned) toolbar.unpinTool(tool.id);
    else toolbar.pinTool(tool.id);
  }

  return (
    <div className="alltools-row">
      <button
        type="button"
        data-row
        className="alltools-run"
        // Keep the text selection in the document when the row is clicked.
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => onRun(event, tool)}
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
        onClick={togglePin}
      >
        <Pin size={12} aria-hidden="true" fill={isPinned ? "currentColor" : "none"} />
        {isPinned ? "Pinned" : "Pin"}
      </button>
    </div>
  );
}
