import { readdirSync } from 'node:fs';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'figma-preview-inventory',
    resolveId(id) {
      if (id === 'virtual:figma-previews') return '\0' + id;
    },
    load(id) {
      if (id !== '\0virtual:figma-previews') return;
      const files = readdirSync(new URL('./public/figma/', import.meta.url))
        .filter(filename => filename.endsWith('.png'));
      return 'export default ' + JSON.stringify(files);
    },
  }],
});
