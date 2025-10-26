/**
 * Editor-related types
 */


export interface EditorState {
  content: any;
  selection: EditorSelection | null;
  isDirty: boolean;
  lastSaved: Date | null;
}

export interface EditorSelection {
  start: number;
  end: number;
  text: string;
}

export interface FloatingToolbarPosition {
  top: number;
  left: number;
}

export interface SlashCommand {
  id: string;
  label: string;
  description: string;
  icon?: string;
  action: () => void;
}

export interface AIHighlight {
  id: string;
  start: number;
  end: number;
  suggestion: string;
  type: 'ai-suggestion' | 'ai-highlight';
}

export interface WordCountStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingTimeMinutes: number;
}

export interface EditorShortcut {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
  description: string;
  action: () => void;
}

