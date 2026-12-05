import { ChevronDown, Grip } from "lucide-react";
import { useEditorTick } from "../editor/editorRef";
import { useCurrentLayout, useUiStore } from "../state/store";
import { AdaptiveZone } from "./AdaptiveZone";
import { AllToolsPanel } from "./AllToolsPanel";
import { CommandSearch } from "./CommandSearch";
import { LayoutChip } from "./LayoutChip";
import { PinnedZone } from "./PinnedZone";

/**
 * The adaptive toolbar, the only toolbar of the app. Left to right:
 * pinned zone, adaptive zone, All tools, spacer, command search, layout chip.
 */
export function Toolbar() {
  // Re-render on every editor change, so buttons show their pressed state (Bold on, ...).
  const editor = useEditorTick();
  const layout = useCurrentLayout();
  const allToolsOpen = useUiStore((state) => state.allToolsOpen);

  // With many tools on the toolbar the buttons get a little narrower, so 6 + 6 still fit at 1440 px.
  const compact = layout.pinned.length + layout.adaptive.length > 9;

  function toggleAllTools() {
    const ui = useUiStore.getState();
    if (ui.allToolsOpen) ui.closeAllTools();
    else ui.openAllTools(null);
  }

  return (
    <div className={compact ? "toolbar toolbar--compact" : "toolbar"} role="toolbar" aria-label="Adaptive toolbar">
      {/* Only the two zones scroll sideways when the window is too narrow. */}
      <div className="toolbar-zones">
        <PinnedZone editor={editor} />
        <AdaptiveZone editor={editor} />
      </div>

      <div className="alltools-wrap">
        <button
          type="button"
          data-alltools-trigger
          className="alltools-btn"
          aria-haspopup="dialog"
          aria-expanded={allToolsOpen}
          onMouseDown={(event) => event.preventDefault()}
          onClick={toggleAllTools}
        >
          <Grip size={18} aria-hidden="true" />
          All tools
          <ChevronDown size={14} aria-hidden="true" />
        </button>
        {allToolsOpen && <AllToolsPanel />}
      </div>

      <div className="toolbar-spacer" />
      <CommandSearch />
      <LayoutChip />
    </div>
  );
}
