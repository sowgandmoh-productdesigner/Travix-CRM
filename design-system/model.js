import library from './library.json';

import { calendar, ghostButtons } from './calendar-catalog.js';

export const { icons } = library;
export const components = [...library.components.map(item => item.name !== 'Buttons' ? item : {
  ...item,
  groups: [...item.groups, ghostButtons],
  specifications: [...item.specifications,
    'Ghost adds 40 Figma variants across Small and Medium, Primary and Secondary, and text and icon-only forms.',
    'Default, Hover and Pressed share a transparent background and the same foreground in Figma. Focused adds the outside focus ring. Disabled uses the source foreground for each form and appearance.',
    'Ghost text buttons are 125 px wide. Icon buttons are 32 or 40 px square. Both have an 8 px radius and use the sourced 24 px icon.',
  ],
}), calendar];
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
