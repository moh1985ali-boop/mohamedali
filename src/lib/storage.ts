import { DEFAULT_PEOPLE } from './correspondence';
import type { ArchivedFile, PersonSuggestion, SavedLetter } from '../types';

const LETTERS_KEY = 'letters';
const PEOPLE_KEY = 'people';
const SEEDED_KEY = 'seeded';
const UNITS2_KEY = 'units2';
const THEME_KEY = 'theme';

export function loadSavedLetters(): { letters: SavedLetter[]; ok: boolean } {
  try {
    const raw = localStorage.getItem(LETTERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return { letters: Array.isArray(parsed) ? parsed : [], ok: true };
  } catch {
    return { letters: [], ok: false };
  }
}

export function persistSavedLetters(letters: SavedLetter[]): boolean {
  try {
    localStorage.setItem(LETTERS_KEY, JSON.stringify(letters));
    return true;
  } catch {
    return false;
  }
}

export function loadPeople(): PersonSuggestion[] {
  let people: PersonSuggestion[] = [];
  let seeded = false;

  try {
    const raw = localStorage.getItem(PEOPLE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    people = Array.isArray(parsed) ? parsed : [];
    seeded = !!localStorage.getItem(SEEDED_KEY);
  } catch {
    return [...DEFAULT_PEOPLE];
  }

  if (!seeded) {
    people = [
      ...DEFAULT_PEOPLE,
      ...people.filter((p) => !DEFAULT_PEOPLE.some((d) => d.who === p.who)),
    ];
    try {
      localStorage.setItem(PEOPLE_KEY, JSON.stringify(people));
      localStorage.setItem(SEEDED_KEY, '1');
    } catch {
      // Ignore storage quota errors
    }
  }

  try {
    if (!localStorage.getItem(UNITS2_KEY)) {
      people = people.map((p) => {
        const preset = DEFAULT_PEOPLE.find((d) => d.who === p.who);
        return preset ? { ...p, to: preset.to } : p;
      });
      localStorage.setItem(PEOPLE_KEY, JSON.stringify(people));
      localStorage.setItem(UNITS2_KEY, '1');
    }
  } catch {
    // Ignore storage errors
  }

  return people;
}

export function persistPeople(people: PersonSuggestion[]): boolean {
  try {
    localStorage.setItem(PEOPLE_KEY, JSON.stringify(people));
    return true;
  } catch {
    return false;
  }
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  } catch {
    // Ignore
  }
  return typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function persistThemePreference(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

// IndexedDB storage for uploaded DOCX and attachment files
function openFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('murasalat', 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('f')) {
        request.result.createObjectStore('f', { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function wrapRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllArchivedFiles(): Promise<ArchivedFile[]> {
  const db = await openFilesDb();
  const tx = db.transaction('f', 'readonly');
  const records = await wrapRequest(tx.objectStore('f').getAll());
  db.close();
  return records as ArchivedFile[];
}

export async function addArchivedFile(file: File): Promise<void> {
  const db = await openFilesDb();
  const tx = db.transaction('f', 'readwrite');
  await wrapRequest(tx.objectStore('f').add({ name: file.name, blob: file }));
  db.close();
}

export async function deleteArchivedFile(id: number): Promise<void> {
  const db = await openFilesDb();
  const tx = db.transaction('f', 'readwrite');
  await wrapRequest(tx.objectStore('f').delete(id));
  db.close();
}
