import type { Editor } from "@tiptap/react";
import { ChevronDown, Pin } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { useUiStore } from "../state/store";
import { runTool } from "../tools/runTool";
import type { Tool } from "../tools/types";
import { openToolMenu } from "./ToolContextMenu";

type Props = {
  tool: Tool;
  editor: Editor | null;
  /** "NEW" or a count like "×3" (adaptive zone only). */
  badge?: string | null;
  /** Shows the pin mark (pinned zone only). */
  pinned?: boolean;
  /** Drag grip, passed in by the pinned zone. */
  grip?: ReactNode;
};

/** Reads a badge out loud in words instead of symbols. */
function badgeForSpeech(badge: string): string {
  return badge === "NEW" ? "new" : `used ${badge.replace("×", "")} times`;
}

/**
 * One tool on the toolbar. It always shows an icon AND a text label,
 * because icon only buttons were a problem for the people we interviewed.
 */
export function ToolButton({ tool, editor, badge, pinned = false, grip }: Props) {
  const listening = useUiStore((state) => state.dictation === "listening");
  const speaking = useUiStore((state) => state.readAloud === "speaking");

  // Dictation and Read Aloud show their running state wherever the button lives.
  const isListening = tool.id === "dictation" && listening;
  const isSpeaking = tool.id === "read-aloud" && speaking;
  const active = Boolean(editor && tool.isActive?.(editor)) || isListening || isSpeaking;
  const isToggle = Boolean(tool.isActive) || tool.id === "dictation" || tool.id === "read-aloud";
  const hasOptions = Boolean(tool.options && tool.options.length > 0);
  const label = isSpeaking ? "Stop" : tool.label;
  const Icon = tool.icon;

  const spoken = [isSpeaking ? "Stop Read Aloud" : tool.label];
  if (isListening) spoken.push("listening");
  if (pinned) spoken.push("pinned");
  if (badge) spoken.push(badgeForSpeech(badge));

  function run(event: MouseEvent<HTMLButtonElement>) {
    // The option menu (if the tool has one) opens under the bottom left corner of the button.
    const rect = event.currentTarget.getBoundingClientRect();
    runTool(tool.id, { source: "toolbar", anchor: { x: rect.left, y: rect.bottom + 4 } });
  }

  const className = [
    "tool-slot",
    active ? "is-active" : "",
    badge ? "has-badge" : "",
    isListening ? "is-listening" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={className}>
      <button
        type="button"
        className="tool-btn"
        aria-label={spoken.join(", ")}
        aria-pressed={isToggle ? active : undefined}
        aria-haspopup={hasOptions ? "menu" : undefined}
        title={label}
        // Keep the text selection in the document: select text first, then click Bold.
        onMouseDown={(event) => event.preventDefault()}
        onClick={run}
        onContextMenu={(event) => openToolMenu(event, tool.id)}
      >
        <Icon className="tool-icon" size={20} aria-hidden="true" />
        <span className="tool-label">
          {label}
          {hasOptions && <ChevronDown className="tool-chevron" size={10} aria-hidden="true" />}
        </span>
      </button>
      {/* Marks sit on top of the button and take no space, so nothing shifts when they appear. */}
      {grip}
      {pinned && <Pin className="tool-pin-mark" size={10} aria-hidden="true" />}
      {badge && (
        <span className={badge === "NEW" ? "tool-badge tool-badge--new" : "tool-badge"} aria-hidden="true">
          {badge}
        </span>
      )}
    </div>
  );
}
