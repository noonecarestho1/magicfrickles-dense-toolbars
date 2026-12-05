import { Check, Info, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { useUiStore } from "../state/store";
import type { ToastAction } from "../state/types";

/** How long a toast stays when the pointer and keyboard focus are elsewhere. */
const AUTO_DISMISS_MS = 6000;
const DEFAULT_ACTIONS: ToastAction[] = [{ label: "OK" }];

/**
 * The one toast of the app. It always appears in the same spot (top left, under the toolbar)
 * so people learn where to look after the toolbar changes.
 */
export function Toast() {
  const toast = useUiStore((state) => state.toast);
  const dismissToast = useUiStore((state) => state.dismissToast);
  // Remember which toast is hovered or focused, so a pause never carries over to the next toast.
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const toastId = toast?.id ?? null;
  const paused = toastId !== null && (hoveredId === toastId || focusedId === toastId);

  // The timer starts again for every new toast and after the pointer or focus leaves.
  useEffect(() => {
    if (!toastId || paused) return;
    const timer = window.setTimeout(dismissToast, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [toastId, paused, dismissToast]);

  const actions = toast?.actions && toast.actions.length > 0 ? toast.actions : DEFAULT_ACTIONS;
  const Icon = toast?.tone === "warning" ? TriangleAlert : toast?.tone === "info" ? Info : Check;

  function runAction(action: ToastAction) {
    action.onClick?.();
    dismissToast();
  }

  return (
    // The live region stays mounted so screen readers announce each new message.
    <div className="toast-region" role="status" aria-live="polite">
      {toast && (
        <div
          key={toast.id}
          className={`toast toast--${toast.tone ?? "success"}`}
          onMouseEnter={() => setHoveredId(toast.id)}
          onMouseLeave={() => setHoveredId(null)}
          onFocus={() => setFocusedId(toast.id)}
          onBlur={() => setFocusedId(null)}
        >
          <Icon className="toast-icon" size={18} aria-hidden="true" />
          <span className="toast-message">{toast.message}</span>
          <span className="toast-actions">
            {actions.map((action, index) => (
              <button
                key={action.label}
                type="button"
                // The last action is the main one (OK), earlier ones are secondary (Undo).
                className={index === actions.length - 1 ? "toast-btn toast-btn--primary" : "toast-btn"}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => runAction(action)}
              >
                {action.label}
              </button>
            ))}
          </span>
        </div>
      )}
    </div>
  );
}
