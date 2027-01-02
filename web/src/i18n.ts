// Languages. English sentences are the keys, and each other language has a file that maps them.
import type { Values } from '../../src/protocol.ts';
import { store } from './connection.ts';

export const LANGUAGES = {
  en: 'English',
  es: 'Español',
  de: 'Deutsch',
  fr: 'Français',
  pt: 'Português',
};
export type Language = keyof typeof LANGUAGES;

const FILES: Record<Exclude<Language, 'en'>, () => Promise<{ default: Record<string, string> }>> = {
  es: () => import('./languages/es.ts'),
  de: () => import('./languages/de.ts'),
  fr: () => import('./languages/fr.ts'),
  pt: () => import('./languages/pt.ts'),
};

export let language: Language = 'en';
let table: Record<string, string> = {};

/** The sentence in the player's language, with its {gaps} filled. Keep `text` a plain string. */
export function t(text: string, values: Values = {}): string {
  const found = table[text] ?? text;
  // One pass, so a name that looks like a gap is left alone.
  return found.replace(/\{(\w+)\}/g, (gap, key: string) => String(values[key] ?? gap));
}

/** Like `t`, for sentences with links in them. Returns the parts in order. */
export function parts<T>(text: string, nodes: Record<string, T>): (string | T)[] {
  return (table[text] ?? text).split(/\{(\w+)\}/).map((part, i) => (i % 2 ? nodes[part]! : part));
}

/** The one the player chose before, or the first of the browser's that we have. */
export function preferredLanguage(): Language {
  const wanted = [store.get<string>('language') ?? '', ...navigator.languages];
  const known = wanted.map((tag) => tag.slice(0, 2).toLowerCase()).find((tag) => tag in LANGUAGES);
  return (known as Language | undefined) ?? 'en';
}

export async function setLanguage(next: Language): Promise<void> {
  try {
    table = next === 'en' ? {} : (await FILES[next]()).default;
  } catch {
    return; // Offline. The screens stay in the language they are in.
  }
  language = next;
  document.documentElement.lang = next;
}
