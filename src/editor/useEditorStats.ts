import type { Editor } from "@tiptap/core";
import { useEffect, useState } from "react";
import { useEditorInstance } from "./editorRef";

export type EditorStats = {
  words: number;
  /** Characters including spaces. */
  characters: number;
  /** Paragraphs, headings and list lines that contain text. */
  paragraphs: number;
  /** Estimate: one page per 500 words, at least 1. */
  pages: number;
};

export const WORDS_PER_PAGE = 500;

const EMPTY_STATS: EditorStats = { words: 0, characters: 0, paragraphs: 0, pages: 1 };

/** Reads the counts from TipTap's CharacterCount extension. */
export function computeStats(editor: Editor): EditorStats {
  const words = editor.storage.characterCount.words();
  const characters = editor.storage.characterCount.characters();

  let paragraphs = 0;
  editor.state.doc.descendants((node) => {
    if (!node.isTextblock) return true;
    if (node.textContent.trim().length > 0) paragraphs += 1;
    return false;
  });

  return { words, characters, paragraphs, pages: Math.max(1, Math.ceil(words / WORDS_PER_PAGE)) };
}

/** Live document counts for the status bar. Updates after every change to the document. */
export function useEditorStats(): EditorStats {
  const editor = useEditorInstance();
  const [stats, setStats] = useState<EditorStats>(EMPTY_STATS);

  useEffect(() => {
    if (!editor) {
      setStats(EMPTY_STATS);
      return;
    }
    const refresh = () => setStats(computeStats(editor));
    refresh();
    editor.on("update", refresh);
    return () => {
      editor.off("update", refresh);
    };
  }, [editor]);

  return stats;
}
