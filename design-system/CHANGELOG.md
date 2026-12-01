# Travix Design System changelog

## 2026-12-01

- Integrated the independent React and Vite documentation site into the Travix CRM repository. Preserved the 26 pages, approved sidebar structure, 106 section links, and three live demos.
- Synchronized verified Figma component, variant, style, and variable specifications. The catalogue records source links, variable IDs, modes, and aliases, and identifies CRM instances separately from reusable definitions.
- Added the current Dropdown Open and Closed states and reusable list row, preserved the earlier Dropdown examples, and corrected the Button Focus Ring preview to include the outside stroke.
- Refined the Light Mode documentation layout with shared responsive gutters, preview panels, reference tables, and native select chevrons. The select controls retain native keyboard behavior.
- Kept the CRM Tailwind source exclusion for the documentation directory. The Design System builds independently and can generate a standalone offline HTML preview.

### Known limitations

- The newer Dropdown set documents Open and Closed through the preview selectors. Figma supplies no option-selection behavior for that set. The Open state also lacks the leading-icon visibility binding present in Closed.
- Column's `State2` has no specified interaction behavior. Four prior catalogue entries remain explicitly unmapped.
- The production build emits a JavaScript chunk-size warning. Figma source links require internet access when opened from the offline preview.
