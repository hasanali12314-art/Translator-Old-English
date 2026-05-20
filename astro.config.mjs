import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://translatoroldenglish.com',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'always',
  },
});
