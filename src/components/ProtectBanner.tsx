import { Lock } from "lucide-react";
import { useUiStore } from "../state/store";

/** Yellow banner under the toolbar while the document is protected. */
export function ProtectBanner() {
  const isProtected = useUiStore((state) => state.isProtected);
  if (!isProtected) return null;

  function stopProtection() {
    const ui = useUiStore.getState();
    ui.setProtected(false);
    ui.showToast({ message: "Protection stopped. You can edit again.", tone: "success" });
  }

  return (
    <div className="protect-banner" role="status">
      <Lock size={16} aria-hidden="true" />
      <strong className="protect-banner-title">PROTECTED DOCUMENT</strong>
      <span className="protect-banner-text">
        This document is protected. Editing is restricted to comments only.
      </span>
      <button type="button" className="protect-banner-stop" onClick={stopProtection}>
        Stop Protection
      </button>
    </div>
  );
}
