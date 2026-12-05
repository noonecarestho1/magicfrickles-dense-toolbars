import { useEditorStats } from "../editor/useEditorStats";
import { useUiStore } from "../state/store";

/** Blue bar at the bottom: page count, live word count, language and dictation state. */
export function StatusBar() {
  const stats = useEditorStats();
  const listening = useUiStore((state) => state.dictation === "listening");

  return (
    <footer className="statusbar">
      <span>
        Page 1 of {stats.pages}
      </span>
      <span>{stats.words.toLocaleString("en-US")} words</span>
      <span>English (United States)</span>
      <span className="statusbar-spacer" />
      {/* Always in the page so screen readers announce the change. */}
      <span className="statusbar-live" aria-live="polite">
        {listening && (
          <span className="listening-pill">
            <span className="listening-dot" aria-hidden="true" />
            Listening… speak now
          </span>
        )}
      </span>
      <span>Saved to this browser</span>
    </footer>
  );
}
