import { Minus, Square, X } from "lucide-react";

/** Blue window title bar: app badge, document name and saved state. */
export function TitleBar() {
  return (
    <header className="titlebar">
      <span className="titlebar-badge" aria-hidden="true">
        W
      </span>
      <span className="titlebar-name">Phase 5 Report.docx</span>
      <span className="titlebar-saved">Saved</span>
      {/* Window controls are decoration only, like in the Figma prototype. */}
      <span className="titlebar-controls" aria-hidden="true">
        <Minus size={16} />
        <Square size={12} />
        <X size={16} />
      </span>
    </header>
  );
}
