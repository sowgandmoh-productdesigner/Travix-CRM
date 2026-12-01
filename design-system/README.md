# Travel CRM Design System

This React and Vite site documents the Travel CRM Figma library. The Design System has its own build and can be hosted independently of the CRM.

## Run locally

Run these commands from `design-system/` with Node.js and pnpm installed.

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

Vite prints the local development address. To build and serve the production files locally, run `pnpm build` followed by `pnpm preview`. The build output is in `dist/`.

## Open offline

Run `pnpm offline`, then double-click **Open Travel CRM Design System.html**. The generated file includes the React app, styles, documentation and preview artwork. Navigation, search and the live demos work from disk. Figma links require internet access.

## What is included

The Light Mode site contains 26 documentation pages and 106 section links. The catalogue includes 49 reusable Figma definitions, 256 variants, seven example instances, and 1,369 icons. The Dropdown page includes the current Open and Closed previews, the reusable list row, and the earlier reference set.

The existing preview selectors show the verified Figma states. Interactive demos are available for Buttons, Badges, and Text Area. See the [changelog](CHANGELOG.md) for the release scope and known limitations.

## Vercel project settings

For a separate Design System project using the Travix CRM repository, set Root Directory to `design-system`. The included `vercel.json` selects Vite, `npm run build` and the `dist` output directory. No environment variables are required.

## Source and maintenance

- `library.json` contains component sets, variants, example instances and icon groups. `figma-reference.json` records observed variable bindings, variable IDs, modes, aliases, text styles and effect styles. Its scope labels distinguish reusable library definitions from CRM usage examples.
- `public/figma/` contains the original reference renders used in the component previews.
- `guidance.js` contains usage and accessibility guidance. `styles.css` contains the base and specimen styles. `presentation.css` contains documentation layout and native select styling.
- The **Specification review** page lists open decisions about foundation scales, grouping, behavior, accessibility and assets. The site uses a system font fallback when Inter is unavailable.

[Travel CRM Figma library](https://www.figma.com/design/2tZGgMLG7P3CGstYNBKZuR/Team-3---CRM-Travel-B2B?node-id=2304-2381)
