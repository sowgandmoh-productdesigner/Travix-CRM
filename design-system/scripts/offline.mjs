import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const read = path => readFileSync(new URL(path, dist), 'utf8');
const images = Object.fromEntries(readdirSync(new URL('figma/', dist))
  .filter(filename => filename.endsWith('.png'))
  .map(filename => [filename, 'data:image/png;base64,' + readFileSync(new URL('figma/' + filename, dist)).toString('base64')]));

const html = read('index.html')
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, path) => '<style>' + read(path) + '</style>')
  .replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g, (_, path) => {
    const data = JSON.stringify(images);
    const bundle = read(path).replace(/<\/script/gi, '<\\/script');
    return '<script>window.__travixOfflineImages = ' + data + ';</script>\n<script type="module">' + bundle + '</script>';
  });

writeFileSync(new URL('../Open Travel CRM Design System.html', import.meta.url), html);
