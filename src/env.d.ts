/// <reference types="astro/client" />

declare module 'virtual:dictionary-en' {
  export const aff: string;
  export const dic: string;
}

declare module 'nspell' {
  export interface NSpellInstance {
    correct(word: string): boolean;
    suggest(word: string): string[];
    add(word: string, model?: string): NSpellInstance;
  }

  export default function nspell(
    dictionary: { aff: string | Uint8Array; dic: string | Uint8Array } | string | Uint8Array,
    dic?: string | Uint8Array
  ): NSpellInstance;
}
