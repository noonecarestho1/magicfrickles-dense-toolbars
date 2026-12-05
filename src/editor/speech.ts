import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { useUiStore } from "../state/store";
import type { ToastInput, UiActions } from "../state/types";
import { getEditor } from "./editorRef";

/* ------------------------------------------------------------------ */
/* Dictation (Web Speech API, with a typed fallback)                   */
/* ------------------------------------------------------------------ */

/** Typed into the document when real dictation is not available. */
export const FALLBACK_SENTENCE = "This sentence was typed by dictation, without touching the keyboard.";
const FALLBACK_MS_PER_CHARACTER = 25;

const FALLBACK_TOAST =
  "Dictation needs Chrome or Edge and a microphone, so a sample sentence was typed instead.";

/** Errors that mean real dictation cannot work here, so the fallback runs. */
const FALLBACK_ERRORS = ["not-allowed", "service-not-allowed", "audio-capture", "network"];

// Minimal types for the Web Speech API. They are not in every TypeScript DOM library.
type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; 0: RecognitionAlternative };
type RecognitionEvent = { results: { length: number; [index: number]: RecognitionResult } };
type RecognitionErrorEvent = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => Recognition;

function getRecognitionConstructor(): RecognitionConstructor | null {
  const speechWindow = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition ?? null;
}

/** Stops whatever dictation is running (real or fallback). Null when idle. */
let stopCurrentDictation: (() => void) | null = null;
/** The fallback explanation is shown once per visit so it does not nag. */
let fallbackToastShown = false;

/**
 * Shows a toast without replacing one that is already on screen. The adaptive
 * toolbar toasts ("Dictation moved to the front", with Undo) appear at the same
 * moment as ours and must not be covered, so this one waits its turn.
 */
function showToastWhenFree(toast: ToastInput): void {
  if (!useUiStore.getState().toast) {
    useUiStore.getState().showToast(toast);
    return;
  }
  const unsubscribe = useUiStore.subscribe((state) => {
    if (state.toast) return;
    unsubscribe();
    useUiStore.getState().showToast(toast);
  });
}

/** Types the preset sentence one character at a time, so it feels like live dictation. */
function typeFallbackSentence(ui: UiActions): void {
  ui.setDictation("listening");
  let index = 0;

  const finish = () => {
    window.clearInterval(timer);
    stopCurrentDictation = null;
    ui.setDictation("idle");
    if (!fallbackToastShown) {
      fallbackToastShown = true;
      showToastWhenFree({ message: FALLBACK_TOAST, tone: "info" });
    }
  };

  const timer = window.setInterval(() => {
    const editor = getEditor();
    // Stop quietly if the editor went away or the document was protected meanwhile.
    if (!editor || editor.isDestroyed || !editor.isEditable) {
      finish();
      return;
    }
    const isLast = index >= FALLBACK_SENTENCE.length;
    // A trailing space lets the person keep typing or dictating right away.
    const character = isLast ? " " : FALLBACK_SENTENCE[index];
    editor.view.dispatch(editor.state.tr.insertText(character).scrollIntoView());
    index += 1;
    if (isLast) finish();
  }, FALLBACK_MS_PER_CHARACTER);

  stopCurrentDictation = finish;
}

/** Listens with the real Web Speech API and writes the words at the cursor as they arrive. */
function listen(editor: Editor, ui: UiActions, RecognitionClass: RecognitionConstructor): void {
  const recognition = new RecognitionClass();
  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = true;

  // The dictated text replaces the selection and grows from `start` to `end`.
  const start = editor.state.selection.from;
  let end = editor.state.selection.to;
  let heardText = false;
  let needsFallback = false;
  let stoppedByUser = false;
  let errorMessage: string | null = null;

  recognition.onresult = (event) => {
    let transcript = "";
    for (let i = 0; i < event.results.length; i += 1) {
      transcript += event.results[i][0].transcript;
    }
    transcript = transcript.trimStart();
    if (!transcript || editor.isDestroyed || !editor.isEditable) return;

    try {
      // Replace the interim words written so far with the newest guess.
      const size = editor.state.doc.content.size;
      const tr = editor.state.tr.insertText(transcript, Math.min(start, size), Math.min(end, size));
      end = start + transcript.length;
      tr.setSelection(TextSelection.create(tr.doc, Math.min(end, tr.doc.content.size)));
      editor.view.dispatch(tr.scrollIntoView());
      heardText = true;
    } catch {
      // The document changed under us (for example the person typed). Keep what is there.
    }
  };

  recognition.onerror = (event) => {
    if (FALLBACK_ERRORS.includes(event.error)) needsFallback = true;
    else if (event.error === "no-speech") errorMessage = "No speech was heard. Choose Dictation and try again.";
    else if (event.error !== "aborted") errorMessage = "Dictation stopped because of an error. Try again.";
  };

  recognition.onend = () => {
    stopCurrentDictation = null;
    ui.setDictation("idle");

    if (needsFallback && !heardText) {
      typeFallbackSentence(ui);
      return;
    }
    if (heardText && !editor.isDestroyed && editor.isEditable) {
      // Trailing space so the next words do not stick to this sentence.
      editor.view.dispatch(editor.state.tr.insertText(" "));
      return;
    }
    if (errorMessage) showToastWhenFree({ message: errorMessage, tone: "warning" });
    else if (!heardText && !stoppedByUser) {
      showToastWhenFree({ message: "No speech was heard. Choose Dictation and try again.", tone: "info" });
    }
  };

  stopCurrentDictation = () => {
    stoppedByUser = true;
    recognition.stop();
  };

  ui.setDictation("listening");
  try {
    recognition.start();
  } catch {
    // start() throws if the browser refuses right away.
    stopCurrentDictation = null;
    typeFallbackSentence(ui);
  }
}

/** The Dictation tool. The first click starts listening, a second click stops. */
export function toggleDictation(editor: Editor, ui: UiActions): void {
  if (stopCurrentDictation) {
    stopCurrentDictation();
    return;
  }
  editor.commands.focus();
  const RecognitionClass = getRecognitionConstructor();
  if (RecognitionClass) listen(editor, ui, RecognitionClass);
  else typeFallbackSentence(ui); // Firefox and others have no SpeechRecognition.
}

/* ------------------------------------------------------------------ */
/* Read Aloud (speech synthesis)                                       */
/* ------------------------------------------------------------------ */

/** Goes up every time reading starts or stops, so old callbacks can be ignored. */
let readAloudSession = 0;

/**
 * Splits text into short pieces. Some Chrome voices cut off a single long
 * utterance after about 15 seconds, so sentences are queued one by one.
 */
function splitForSpeech(text: string): string[] {
  const sentences = text.match(/[^.!?\n]+[.!?]*\s*/g) ?? [text];
  const chunks: string[] = [];
  let currentChunk = "";
  for (const sentence of sentences) {
    if (currentChunk && (currentChunk + sentence).length > 220) {
      chunks.push(currentChunk.trim());
      currentChunk = "";
    }
    currentChunk += sentence;
  }
  if (currentChunk.trim()) chunks.push(currentChunk.trim());
  return chunks.filter((chunk) => chunk.length > 0);
}

export function stopReadAloud(ui: UiActions): void {
  readAloudSession += 1;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  ui.setReadAloud("idle");
}

/** The Read Aloud tool. Speaks the selection, or the whole document. A second click stops. */
export function toggleReadAloud(editor: Editor, ui: UiActions): void {
  if (!("speechSynthesis" in window)) {
    ui.showToast({ message: "Read Aloud is not supported in this browser.", tone: "warning" });
    return;
  }
  if (useUiStore.getState().readAloud === "speaking") {
    stopReadAloud(ui);
    return;
  }

  const { from, to, empty } = editor.state.selection;
  const text = empty ? editor.getText({ blockSeparator: "\n" }) : editor.state.doc.textBetween(from, to, "\n", " ");
  const chunks = splitForSpeech(text);
  if (chunks.length === 0) {
    ui.showToast({ message: "There is no text to read aloud yet.", tone: "info" });
    return;
  }

  const synth = window.speechSynthesis;
  synth.cancel(); // clear anything left over from before
  readAloudSession += 1;
  const session = readAloudSession;
  const finish = () => {
    if (session === readAloudSession) ui.setReadAloud("idle");
  };

  chunks.forEach((chunk, index) => {
    const utterance = new SpeechSynthesisUtterance(chunk);
    utterance.lang = "en-US";
    utterance.onerror = finish;
    if (index === chunks.length - 1) utterance.onend = finish;
    synth.speak(utterance);
  });
  ui.setReadAloud("speaking");
}

// Speech keeps playing across a reload unless it is cancelled.
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  });
}
