import library from './library.json';

export const { components, icons } = library;
export { tokens } from './reference.js';
const figma = 'https://www.figma.com/design/2tZGgMLG7P3CGstYNBKZuR/Team-3---CRM-Travel-B2B';
export const source = id => figma + '?node-id=' + encodeURIComponent(id.replace(':', '-'));
export const slug = text => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const pages = {
  'Get started': [['overview', 'Overview'], ['accessibility', 'Accessibility'], ['specification-review', 'Specification review']],
  Foundations: [['foundations', 'Foundations overview'], ['design-tokens', 'Design tokens'], ['iconography', 'Iconography']],
};
export const componentPages = { 'Base components': [], 'Patterns and components': [] };
for (const item of components) componentPages[item.category].push([slug(item.name), item.name]);
for (const entries of Object.values(componentPages)) {
  entries.sort(([, first], [, second]) => first.localeCompare(second, 'en'));
}
export const componentIndex = new Map(components.map(item => [slug(item.name), item]));
