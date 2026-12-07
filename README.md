# Magicfrickles: Adaptive Toolbar Word Processor

A small, working word processor in the browser whose only toolbar is our adaptive toolbar: a pinned zone you control, a zone that adapts to what you use, typo tolerant tool search, and toolbar layouts saved by task.

**Team Magicfrickles:** Issa Areja, James Loubal-Gray, Gokul Krishna Radhakrishnan Nair, Yaseen Zuberi

**Course:** CSC 642 Human Computer Interaction, San Francisco State University, Fall 2026 (Phase 5)

**Figma prototype (Phase 4 Revised):** https://www.figma.com/proto/2r62qK8MfdemdGJiO5TCPo?node-id=167-3&starting-point-node-id=167%3A3

![The app with the pinned zone, the adaptive zone, All tools, search and the layout chip](docs/screenshots/overview.png)

## Setup

You need [Node.js](https://nodejs.org) 20 or newer (it comes with npm).

```bash
git clone https://github.com/noonecarestho1/magicfrickles-dense-toolbars.git
cd magicfrickles-dense-toolbars
npm install
npm run dev
```

Open the localhost address that the last command prints (usually http://localhost:5173) in **Chrome or Edge**.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Type checks and builds the production version into `dist/` |
| `npm run preview` | Serves the built version locally |
| `npm test` | Runs the unit tests for the adaptive rules, layout names and search |

To start over at any time, open the **File** tab and choose **Reset demo**. It clears everything the app saved in the browser and reloads.

## Dependencies

| Package | Why it is used |
| --- | --- |
| `react`, `react-dom` | The user interface |
| `vite`, `@vitejs/plugin-react`, `typescript` | Dev server, build and type checking |
| `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit` | The document editor (free, MIT licensed TipTap core). Gives paragraphs, headings, lists, bold, italic, underline, strikethrough, links, horizontal line, undo and redo |
| `@tiptap/extension-text-style`, `@tiptap/extension-highlight` | Font, font size, text color and highlight |
| `@tiptap/extension-subscript`, `@tiptap/extension-superscript` | Subscript and superscript |
| `@tiptap/extensions` | Placeholder text and keeping the selection visible while a dialog is open |
| `@tiptap/extension-text-align` | Align left, center, right and justify |
| `@tiptap/extension-image` | Images, stored in the document as data URLs |
| `@tiptap/extension-table` | Tables with add and remove row and column |
| `@tiptap/extension-character-count` | Live word and character counts |
| `katex` | Renders equations |
| `zustand` | App state, saved to the browser's localStorage |
| `fuse.js` | Fuzzy search, so a typo like "protet" still finds Protect Document |
| `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | Drag to reorder pinned tools, with keyboard support |
| `lucide-react` | Icons |
| `vitest` | Unit tests |

No paid TipTap packages are used. Indent, paragraph line spacing, page break, comments, equations and the find and replace highlighting are small custom extensions in `src/editor/extensions/`.

## Implemented features

### The four flows

Each flow works from start to finish with real input, saved state and feedback. Use **File > Reset demo** first to start from a fresh state.

**Flow 1. Bring a buried tool forward (Dictation)**

1. Click **All tools** and choose **Dictation**. Allow the microphone and say a sentence. (In a browser without speech recognition, a sample sentence is typed instead.)
2. Dictation joins the end of the adaptive zone with a **NEW** badge, and a message says how many more uses move it to the front.
3. Use Dictation two more times. It moves to the first slot with a count badge, and a message explains why and offers **Undo**.
4. Click Undo to put the old order back. Refresh the page: everything is still there.

![Flow 1](docs/screenshots/flow1-dictation.png)

**Flow 2. Layouts named by task**

1. Click the layout chip on the right (**English Homework**) and choose **Math Homework**. Both zones change, and a message offers **Switch back**.
2. Click **Equation** and then **Insert**. A rendered equation appears in the document.
3. Open the chip again and click **Rename** next to **Statistics** (every layout has its own Rename, so you do not have to switch to it first). Type `Lab Report` and press Enter. The menu updates, and so does the chip when that layout is the current one.
4. Try an empty name or a name that is already taken. An error shows and nothing is saved.
5. Choose **+ New layout for another task** to make your own (up to 5).

![Flow 2](docs/screenshots/flow2-layouts.png)

**Flow 3. Typo tolerant search and pin**

1. Press **Ctrl + /** (Cmd + / on a Mac) and type `protet`.
2. **Protect Document** is the first result, and the header reads `SHOWING "PROTECT" · YOU TYPED "PROTET"`.
3. Click **Pin** on that result. It appears in the pinned zone.
4. Click it. The document becomes read only and a yellow banner appears. **Stop Protection** makes it editable again.

![Flow 3](docs/screenshots/flow3-search-protect.png)

**Flow 4. Pin and drag to reorder**

1. Right click **Table** in the adaptive zone and choose **Pin to toolbar**.
2. Drag Table to the front of the pinned zone. (With the keyboard: focus the grip, press Space, use the arrow keys, press Space again.)
3. A message confirms the move and offers **Undo**. The order is kept after a refresh.

![Flow 4](docs/screenshots/flow4-drag-pin.png)

### Everyday word processor tools

Every tool lives in **All tools** (grouped by category) and in search. Clicking a tab name (Home, Insert, Layout, References, Review, View) opens a menu right under that tab with every tool of that category. Tools run from there count as uses, and each row has a Pin button.

- **File:** New blank document, Open the sample document, Print, Reset demo

Inside each tab the tools sit under the same group names as Word's ribbon, so they are where people expect them. Search results show the tab and group too, for example "Home · Font".

| Tab | Group | Tools |
| --- | --- | --- |
| Home | Font | Font, Font size, Bold, Italic, Underline, Strikethrough, Subscript, Superscript, Text color, Highlight, Clear formatting |
| Home | Paragraph | Bullet list, Numbered list, Align left, Align center, Align right, Justify |
| Home | Styles | Styles (Normal, Title, Heading 1 to 3) |
| Home | Editing | Undo, Redo, Find and replace (find next, replace, replace all, match count) |
| Home | Voice | Dictation, Read Aloud |
| Insert | Tables | Table (3 by 3, add and delete rows and columns) |
| Insert | Illustrations | Image (upload), Horizontal line |
| Insert | Links | Link |
| Insert | Symbols | Equation |
| Layout | Paragraph | Line spacing (1.0, 1.15, 1.5, 2.0), Increase indent, Decrease indent |
| Layout | Page setup | Page break |
| References | Table of contents | Table of contents (built from the headings) |
| References | Footnotes | Footnote (numbered, with the note at the end of the document) |
| Review | Comments | Comment (with a comments panel: add, list, resolve) |
| Review | Protect | Protect Document |
| Review | Proofing | Word count |
| View | Zoom | Zoom (75% to 150%) |
| View | Show | Comments panel |

- **Status bar:** live word count and an approximate page count
- **Autosave:** the document, layouts, pins and usage counts are saved in the browser

Formatting works the way it does in Word: select text, then click the tool.

## How the adaptive toolbar works

The toolbar has two zones, and each layout keeps its own copy of both.

- **Pinned zone (solid border).** These tools never move on their own. Only you add, remove or reorder them. It holds up to 6 tools.
- **Adaptive zone (dashed border).** This zone follows what you use, slowly and with an explanation every time. It holds up to 6 tools.

The rules:

1. **Every use counts.** Running a tool from the toolbar, All tools, search or a keyboard shortcut adds one to its count in the current layout.
2. **A tool joins after one use.** A tool that is not on the toolbar joins the end of the adaptive zone with a NEW badge. If the zone is full, it takes the place of the least used tool that is not new, and the message names the tool that made room.
3. **A tool moves to the front after three uses.** Once a tool has been used 3 times and more than the tool in the first slot, it moves to the first slot and shows its count. The other tools shift right by one. Nothing is ever shuffled.
4. **Every change is explained and can be undone.** A message appears in the same spot each time, says what changed and why, and has an Undo button.
5. **Pin** a tool by right clicking it (in the adaptive zone, All tools or search) and choosing **Pin to toolbar**. It moves to the end of the pinned zone.
6. **Unpin** by right clicking a pinned tool. It goes to the front of the adaptive zone.
7. **Drag** pinned tools to reorder them.
8. **Hide from toolbar** removes a tool from the adaptive zone and sets its count back to 0.

The rules are plain functions in `src/state/adaptive.ts` and are covered by tests in `tests/adaptive.test.ts`.

## Project structure

```
src/
  editor/       TipTap setup, custom extensions, dictation and read aloud
  tools/        catalog.ts (every tool, the single source of truth) and runTool.ts (runs a tool and counts the use)
  state/        adaptive rules, layouts, search and the saved store
  components/   title bar, tab row, toolbar zones, All tools, search, layout menu, toasts, dialogs
  data/         the sample document
tests/          unit tests
docs/           screenshots and Figma reference images
```

## Limitations

- **Saved in this browser only.** There is no file import or export. Clearing the site data, or choosing Reset demo, erases the document and the layouts.
- **Dictation needs Chrome or Edge and microphone permission.** Chrome sends the audio to its speech service, so it also needs an internet connection. In other browsers, or without a microphone, a sample sentence is typed instead so the flow can still be followed.
- **Read Aloud** uses the voices installed in the browser.
- **The page count is approximate** (about 500 words per page). The document is one continuous page and a page break is shown as a marker.
- **Images are stored inside the document**, so very large images are refused to stay within the browser's storage limit.
- **No accounts and no real collaboration.** Comments are local and have no author.
- **Novice and pro modes are not built.** They were deferred in our Phase 4 report.
- **The table of contents is a snapshot.** It does not update when headings change, so insert it again after editing. Footnotes are not renumbered if one is deleted.
- **The sample document is mock content.**

## Development notes

`DEVLOG.md` records what was built at each milestone, which tools helped, what went wrong, and where AI suggestions conflicted with our research or the Phase 4 design.
