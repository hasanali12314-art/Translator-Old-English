import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://translatoroldenglish.com',
  trailingSlash: 'always',
  compressHTML: true,
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
});
