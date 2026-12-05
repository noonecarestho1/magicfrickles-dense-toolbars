import type { Editor } from "@tiptap/react";
import { Sparkles } from "lucide-react";
import { badgeFor } from "../state/adaptive";
import { useCurrentLayout } from "../state/store";
import { getTool } from "../tools/catalog";
import { ToolButton } from "./ToolButton";

/** Dashed zone: tools the app brings forward based on use. Order comes from the store. */
export function AdaptiveZone({ editor }: { editor: Editor | null }) {
  const layout = useCurrentLayout();
  const tools = layout.adaptive.map((id) => getTool(id)).filter((tool) => tool !== undefined);

  return (
    <section className="zone zone--adaptive" aria-label="Adaptive tools, most used first">
      <div className="zone-tools">
        {tools.length === 0 && <p className="zone-empty">Tools you use will appear here</p>}
        {tools.map((tool) => (
          <ToolButton key={tool.id} tool={tool} editor={editor} badge={badgeFor(layout, tool.id)} />
        ))}
      </div>
      <div className="zone-label">
        <Sparkles size={11} aria-hidden="true" />
        Adapts to you · most used first
      </div>
    </section>
  );
}
