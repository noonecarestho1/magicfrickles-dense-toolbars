import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import type { Announcements, DragEndEvent, Modifier, UniqueIdentifier } from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Editor } from "@tiptap/react";
import { GripVertical, Pin } from "lucide-react";
import { useCurrentLayout, useToolbarStore } from "../state/store";
import { getTool } from "../tools/catalog";
import type { Tool } from "../tools/types";
import { ToolButton } from "./ToolButton";

/** Dragged tools only slide left and right inside the zone. */
const lockToRow: Modifier = ({ transform }) => ({ ...transform, y: 0 });

const DRAG_INSTRUCTIONS =
  "To reorder a pinned tool, press Space on its grip, use the left and right arrow keys to move it, " +
  "then press Space again to drop it. Press Escape to cancel.";

function labelOf(id: UniqueIdentifier): string {
  return getTool(String(id))?.label ?? String(id);
}

/**
 * Solid blue zone: tools the user pinned. Nothing here ever moves by itself.
 * The user reorders by dragging (mouse) or with the grip (keyboard).
 */
export function PinnedZone({ editor }: { editor: Editor | null }) {
  const layout = useCurrentLayout();
  const tools = layout.pinned.map((id) => getTool(id)).filter((tool) => tool !== undefined);

  const sensors = useSensors(
    // A drag starts only after 6 px of movement, so a plain click still runs the tool.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function positionOf(id: UniqueIdentifier): number {
    return tools.findIndex((tool) => tool.id === id) + 1;
  }

  // Spoken by screen readers while a tool is being moved.
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      `Picked up ${labelOf(active.id)}. It is in position ${positionOf(active.id)} of ${tools.length}.`,
    onDragOver: ({ active, over }) =>
      over ? `${labelOf(active.id)} is over position ${positionOf(over.id)} of ${tools.length}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? `${labelOf(active.id)} was dropped in position ${positionOf(over.id)} of ${tools.length}.`
        : `${labelOf(active.id)} was dropped.`,
    onDragCancel: ({ active }) => `Moving ${labelOf(active.id)} was cancelled.`,
  };

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = layout.pinned.indexOf(String(active.id));
    const to = layout.pinned.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    // The store saves the new order and shows the toast with Undo.
    useToolbarStore.getState().reorderPinned(from, to);
  }

  return (
    <section className="zone zone--pinned" aria-label="Pinned tools">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[lockToRow]}
        onDragEnd={onDragEnd}
        accessibility={{ announcements, screenReaderInstructions: { draggable: DRAG_INSTRUCTIONS } }}
      >
        <SortableContext items={tools.map((tool) => tool.id)} strategy={horizontalListSortingStrategy}>
          <div className="zone-tools">
            {tools.length === 0 && <p className="zone-empty">Right click a tool to pin it here</p>}
            {tools.map((tool) => (
              <SortableTool key={tool.id} tool={tool} editor={editor} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <div className="zone-label">
        <Pin size={11} aria-hidden="true" />
        Pinned · drag to reorder
      </div>
    </section>
  );
}

/** One pinned tool that can be dragged. The whole tool drags with the mouse, the grip with the keyboard. */
function SortableTool({ tool, editor }: { tool: Tool; editor: Editor | null }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: tool.id });

  const grip = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      className="tool-grip"
      {...attributes}
      aria-label={`Reorder ${tool.label}`}
      title="Drag to reorder"
      onMouseDown={(event) => event.preventDefault()}
    >
      <GripVertical size={12} aria-hidden="true" />
    </button>
  );

  return (
    <div
      ref={setNodeRef}
      className={isDragging ? "sortable-tool is-dragging" : "sortable-tool"}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...listeners}
    >
      <ToolButton tool={tool} editor={editor} pinned grip={grip} />
    </div>
  );
}
