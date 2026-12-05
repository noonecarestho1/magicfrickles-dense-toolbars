import { CommentsPanel } from "./components/CommentsPanel";
import { Dialogs } from "./components/Dialogs";
import { FindReplace } from "./components/FindReplace";
import { OptionMenu } from "./components/OptionMenu";
import { Page } from "./components/Page";
import { ProtectBanner } from "./components/ProtectBanner";
import { StatusBar } from "./components/StatusBar";
import { TabRow } from "./components/TabRow";
import { TitleBar } from "./components/TitleBar";
import { Toast } from "./components/Toast";
import { Toolbar } from "./components/Toolbar";
import { ToolContextMenu } from "./components/ToolContextMenu";
import { useUiStore } from "./state/store";

/**
 * The window, top to bottom: title bar, tab names, the adaptive toolbar,
 * the protect banner (only while protected), the gray canvas with the page, and the status bar.
 */
export default function App() {
  const zoom = useUiStore((state) => state.zoom);
  return (
    <div className="app">
      <TitleBar />
      <TabRow />
      <Toolbar />
      <ProtectBanner />

      <div className="canvas-area">
        <main className="canvas">
          <div className="canvas-row">
            <div className="canvas-page" style={{ zoom }}>
              <Page />
            </div>
            <CommentsPanel />
          </div>
        </main>
        {/* These float over the canvas and stay put while the page scrolls. */}
        <Toast />
        <FindReplace />
      </div>

      <StatusBar />

      {/* Menus and dialogs are positioned against the window. */}
      <OptionMenu />
      <ToolContextMenu />
      <Dialogs />
    </div>
  );
}
