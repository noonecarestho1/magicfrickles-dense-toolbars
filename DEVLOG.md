# Development log

Short running notes for the Phase 5 report: what was built, which tools helped, what went wrong, and where AI output conflicted with our research or the Phase 4 design.

## How it was built

- **Tools:** Claude Code (AI coding agent), React 19, Vite, TypeScript, TipTap 3, zustand, Fuse.js, dnd-kit, KaTeX, Vitest. The Figma MCP connector was used to pull the Phase 4 Revised screens as reference images (`docs/design/`).
- **Process:** the build plan (`CLAUDE_CODE_BUILD_PLAN.md`, written from the Phase 4 report and the team's decisions) was given to Claude Code. It first wrote the shared type contracts (`src/tools/types.ts`, `src/state/types.ts`) and the single tool runner (`src/tools/runTool.ts`), then ran three AI agents in parallel against those contracts: one for the adaptive rules, layouts, search and tests, one for the editor and the tool catalog, and one for the toolbar interface. A final pass joined the parts, fixed the problems below, and walked all four flows in Chrome and Firefox with an automated script (31 checks, no console errors).
- **Note on commits:** the plan asked for one commit per milestone. Because the parts were built in parallel, milestones M0 to M5 arrived together, so the history has fewer, larger commits than the plan describes.

## Milestones

### M0 Scaffold
- Vite + React + TypeScript app, TipTap editor on a Letter sized page, sample document, tool catalog, live word count, autosave to localStorage.
- **Went wrong:** the scaffold installed TipTap 3, whose packages differ from the TipTap 2 examples the AI knew best. Underline and Link are now part of StarterKit and the table pieces come as one TableKit. Fixed by reading the installed packages instead of relying on memory, and removing seven packages that were installed but not needed.

### M1 Flow 1: bring a buried tool forward (Dictation)
- All tools panel, usage counting, NEW badge, move to front at 3 uses, toasts with Undo, real dictation through the Web Speech API with a typed fallback.
- **Went wrong:** the fallback message ("dictation needs Chrome or Edge") first appeared immediately and covered the "moved to the front" Undo message that Flow 1 depends on. It now waits until no message is showing and appears once per page load.

### M2 Flow 2: layouts named by task
- Layout chip and menu, switch with "Switch back", rename with validation (1 to 30 characters, unique, case ignored), new layout, up to 5 layouts, each with its own pinned and adaptive tools and counts.

### M3 Flow 3: typo tolerant search and pin
- Ctrl + / search with Fuse.js, the `SHOWING "PROTECT" · YOU TYPED "PROTET"` header, Pin from results, Protect Document with the yellow banner and Stop Protection.

### M4 Flow 4: pin and drag to reorder
- Right click menu (Pin, Unpin, Hide), dnd-kit sortable pinned zone with mouse and keyboard, Undo message.

### M5 Rest of the everyday tools
- 35 tools in one catalog. Custom TipTap extensions for indent, paragraph line spacing, page break, comments, equations and search highlighting. Find and replace, comments panel, word count, link and equation dialogs, table row and column actions.
- **Went wrong:** a tool's own message could be replaced a moment later by the adaptive message. Example: using Table outside a table said "Click inside a table first." and was instantly replaced by "Table added to your toolbar", so the use was counted even though nothing happened. Fixed in `runTool.ts`: if a tool answers with a warning, the use is not counted and the warning stays.
- **Went wrong:** Link could not be edited with just the cursor inside an existing link, because the "select text first" check ran first. Fixed so an active link counts as a selection.

### M6 Polish, tests, README
- 70 unit tests for the adaptive rules, layout name validation and search (including the "protet" case). Focus outlines, aria labels, keyboard support for menus and dragging, "Reset demo" in the File tab.
- Screenshots in `docs/screenshots/` are taken by the automated walk.

### After the first team review
- **Changed:** clicking a tab name first opened the All tools panel filtered to that category, next to the All tools button. In review this felt disconnected from the tab that was clicked. Each tab now opens its own menu directly under its name with that category's tools. It is still not a ribbon: it is a list with labels and a Pin button on every row, and uses from it count toward the adaptive zone.
- **Added:** the File tab now has New blank document, Open the sample document and Print, next to Reset demo.

### After the second team review
- **Added:** References (Table of contents, Footnote) and View (Zoom, Comments panel) so no tab is empty. The Home menu is grouped under Text, Paragraph and Tools. All 39 tools are still one catalog.
- **Changed:** when a full adaptive zone pushes a tool out, the message now names it ("Align center added to your toolbar in place of Table, which you used least."). This was item 11 below, first left out to keep the plan's exact text, and adopted by the team because a tool should never disappear without a reason.

### After the third team review
- **Changed:** tools are now grouped inside every tab under the group names from Word's ribbon (Home: Font, Paragraph, Styles, Editing, Voice; Insert: Tables, Illustrations, Links, Symbols; and so on). The groups show in the tab menus, in All tools, and next to each search result ("Home · Font"). The earlier Home headings (Text, Paragraph, Tools) were the AI's own names; the team replaced them with the names people already know, which fits our finding that people look for a tool where they remember it.
- The group of each tool is one field in the catalog and the order is one table in `src/tools/groups.ts`, so the three places can never disagree.

### Teammate feedback on the running app
- **Reported:** "Switching to Statistics does not allow to rename." Cause: Rename was shown only on the current layout's row, and the menu closes after a switch, so the teammate had to reopen the menu to find it. Fixed: every row in the layout menu now has its own Rename, so any layout can be renamed in place.
- **Reported:** "the user cannot type 'protet', it is only clickable from the drop down." Not reproduced in the app: typing `protet` in the search box (by clicking it or with Ctrl + /) shows Protect Document with the corrected header, and Enter runs it. This is covered by the automated walk in Chrome and Firefox. The description matches the Figma prototype, where search is a click through hotspot.

## Where AI output conflicted with our research or design

These are the places where the AI's first idea went against the user research or the Phase 4 design, and what was done instead.

1. **Sorting the whole adaptive zone by use.** The AI's first reading of "most used first" was to re-sort the zone after every click. Our Phase 4 finding was that tools must not jump around. The rule is that one tool moves to the first slot after 3 uses and the others shift right by one. A test checks that the rest keep their order.
2. **Letting pinned tools move.** A general "most used" model would also reorder Bold, Italic and Underline. Pinned tools never move on their own. Their uses count only for the "Most used" list in search.
3. **Pushing out the newest tool when the zone is full.** The simplest rule removes the tool with the lowest count, which is the tool that just joined. The tool the user just went looking for would vanish, so new tools are protected and the least used older tool leaves instead.
4. **A classic tab ribbon.** The AI reached for `role="tablist"` and a panel per tab. There is no ribbon in our design. The tab names are plain buttons that open All tools on that category.
5. **Icon only or cut off labels.** To fit 12 tools, the AI first used fixed width buttons with labels cut short by "...". Our research found that people need readable labels, so every button keeps its full label and grows with it.
6. **Copying the picture instead of the behavior.** The Figma right click menu shows "Copy" and "Keyboard shortcut". The AI wanted to add them to match the picture. They were left out because they would be dead items in a prototype that has to really work.
7. **Flat All tools list.** The Figma screen shows one A to Z list. The build plan, written after testing, groups the list by category. The plan was followed.
8. **Message position.** The AI placed the "Listening" indicator beside the toast, which would move or cover it. Messages must appear in the same spot every time, so the indicator went to the status bar and the Dictation button pulses.
9. **Library defaults that broke the design.**
   - TipTap's line height is an inline style, so it changed only the selected words. Line spacing is a paragraph setting in Word, so a small custom extension was written.
   - TipTap makes a protected (read only) editor reject everything, but our banner says comments are still allowed. Comments are applied directly so they work while protected.
   - TipTap's built in Ctrl + B, I, U shortcuts bypass the toolbar, so those uses would not be counted (rule 1). They are intercepted and sent through the same tool runner.
   - The default "clear formatting" also removed links and comment highlights. It now removes formatting only.
10. **Paid extensions.** For equations the AI considered TipTap's math extension. To stay clear of any paid or Pro package, a small custom node stores LaTeX and renders it with KaTeX.
11. **Wanting to add to the design.** The AI wanted to add "It replaced X" to the message when a full zone pushes a tool out. The message text from the plan was kept as written. This is noted as a possible improvement for the team to decide.

## Not verified by the automated walk

- Real speech recognition with a microphone (the headless test browser has no microphone, so the walk covers the typed fallback).
- The sound of Read Aloud (only the speaking and stopped states were checked).
- Image upload through the real file picker.
