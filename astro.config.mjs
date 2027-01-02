import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';

const VIRTUAL_DICT_ID = 'virtual:dictionary-en';
const RESOLVED_VIRTUAL_DICT_ID = `\0${VIRTUAL_DICT_ID}`;

function dictionaryEnVitePlugin() {
  return {
    name: 'dev-handbook-dictionary-en',
    resolveId(id) {
      if (id === VIRTUAL_DICT_ID) return RESOLVED_VIRTUAL_DICT_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_DICT_ID) return null;
      const rootDir = path.dirname(fileURLToPath(import.meta.url));
      const dictDir = path.join(rootDir, 'node_modules', 'dictionary-en');
      const aff = fs.readFileSync(path.join(dictDir, 'index.aff'), 'utf8');
      const dic = fs.readFileSync(path.join(dictDir, 'index.dic'), 'utf8');
      return `export const aff = ${JSON.stringify(aff)};\nexport const dic = ${JSON.stringify(dic)};\n`;
    },
  };
}

export default defineConfig({
  site: 'https://dev-handbook-tau.vercel.app',
  output: 'static',
  vite: {
    plugins: [dictionaryEnVitePlugin()],
    optimizeDeps: {
      exclude: ['@electric-sql/pglite'],
    },
    worker: {
      format: 'es',
    },
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark-default',
      wrap: false,
    },
  },
});
