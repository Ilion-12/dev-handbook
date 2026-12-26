import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dev-handbook-tau.vercel.app',
  output: 'static',
  markdown: {
    shikiConfig: {
      theme: 'github-dark-default',
      wrap: false,
    },
  },
});
