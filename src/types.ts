export type Salutation = 'f' | 'm' | 'df' | 'dm';

export interface LetterDraft {
  date: string;
  g: Salutation;
  who: string;
  to: string;
  subject: string;
  body: string;
  att: string;
  cc: string;
}

export interface SavedLetter extends LetterDraft {
  id: number;
  file?: number;
}

export interface PersonSuggestion {
  who: string;
  to: string;
  g: Salutation;
}

export interface ArchivedFile {
  id: number;
  name: string;
  blob: Blob;
  text?: string;
}

export interface LetterPart {
  paragraphIndex: number;
  text: string;
  isHeading?: boolean;
  align?: 'center' | 'justify' | 'start';
  underline?: boolean;
  bold?: boolean;
  small?: boolean;
}
