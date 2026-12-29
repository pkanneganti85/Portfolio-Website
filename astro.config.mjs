// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://prabhavkanneganti.com',
  output: 'static',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  compressHTML: true,
});
