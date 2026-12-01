import React from 'react';
import { components, source, tokens } from './model.js';
import { Intro, Section, Table } from './shared.jsx';

function Tile({ page, mark, title, children }) {
  return <a className="tile" href={'#' + page}>
    <span className="tile-mark" aria-hidden="true">{mark}</span><h3>{title}</h3><p>{children}</p>
  </a>;
}

function Panel({ title, children }) {
  return <div className="panel"><h3>{title}</h3><p>{children}</p></div>;
}

export function Overview() {
  return <>
    <div className="hero">
      <p className="eyebrow">Travel CRM</p>
      <h1>Design System</h1>
      <p className="lead">A practical guide to the foundations, tokens and reusable components behind the Travel CRM interface.</p>
      <a className="action" href="#foundations">Explore foundations</a>
    </div>
    <Section id="browse" title="Browse the system"><div className="grid">
      <Tile page="design-tokens" mark="◫" title="Design tokens">{tokens.length} named Figma values for colour, type, spacing and more.</Tile>
      <Tile page="buttons" mark="◈" title="Components">{components.length} source pages with variants, states, examples and guidance.</Tile>
      <Tile page="accessibility" mark="Aa" title="Accessibility">Keyboard, labelling and feedback checks for the CRM interface.</Tile>
    </div></Section>
    <Section id="principles" title="Design principles"><div className="grid">
      <Panel title="Consistency">Use the established component and its variants before creating a one-off control.</Panel>
      <Panel title="Clear hierarchy">Pair controls with concise labels and keep related actions grouped.</Panel>
      <Panel title="Useful feedback">Choose status and feedback components that explain what happened and what comes next.</Panel>
    </div></Section>
    <p className="muted">Source <a href={source('2304:2381')}>Travel CRM component guide in Figma</a></p>
  </>;
}

export function Foundations() {
  return <>
    <Intro group="Foundations" title="Foundations overview" description="Explore foundations observed in the Travel CRM library. Each token links to the Figma component or set where it was observed." />
    <Section id="catalog" title="Foundation categories"><div className="grid">
      <Tile page="design-tokens/colour" mark="◫" title="Colour">Semantic roles for text, surfaces, borders, controls and feedback.</Tile>
      <Tile page="design-tokens/type" mark="Aa" title="Typography">Inter styles, sizes, weights and line heights.</Tile>
      <Tile page="design-tokens/space" mark="↔" title="Spacing and shape">Gap, padding, radius and other sizing values in the source.</Tile>
      <Tile page="iconography" mark="◇" title="Iconography">Browse the Magicoon icon library by source group.</Tile>
    </div></Section>
    <div className="callout">The Foundations canvas is empty. The catalogue documents observed bindings from the live library and linked CRM examples. Review the <a href="#specification-review">open specification decisions</a> before treating these observed values as complete scales.</div>
  </>;
}

export function Accessibility() {
  return <>
    <Intro group="Get started" title="Accessibility" description="Use these implementation checks alongside the component-specific guidance and verify them in the product." />
    <Section id="checks" title="Review checklist">
      <div className="grid">
        <Panel title="Keyboard and focus">Verify every control with the keyboard, including opening, dismissing and returning focus from overlays.</Panel>
        <Panel title="Names and instructions">Give controls accessible names and associate field hints, limits and errors with their inputs.</Panel>
        <Panel title="State and feedback">Communicate selection, status and error through text, shape or semantics in addition to colour.</Panel>
        <Panel title="Contrast and zoom">Check actual foreground and background pairings and test layout at increased zoom and narrow viewport widths.</Panel>
      </div>
      <p>Reference <a href="https://www.w3.org/TR/WCAG22/">WCAG 2.2</a></p>
    </Section>
  </>;
}

const decisions = [
  ['Foundations', 'The Foundations landing page is empty. Figma variables, text styles and effect styles govern the reference catalogue.', 'Confirm mappings for Base/White, Shadow/sm, subtle-medium and var(--radius-md). Existing entries remain visible while mappings are open.'],
  ['Component names', 'The Select page includes sidebar, profile, tabs and checkbox controls. The Notification page includes steppers.', 'Confirm the website grouping and preferred public names.'],
  ['Behavior', 'Figma variants show visual states. The inspected pages provide limited keyboard, validation and responsive rules.', 'Approve the proposed guidance and confirm interaction contracts, empty and loading behavior, and responsive layout rules where applicable.'],
  ['Accessibility', 'The source default Filled Primary button label is white on #3b82f6 (3.68:1). The field border #e5e5e5 against white measures 1.26:1.', 'Confirm accessible colour pairings and when the field boundary must convey the control. Review with the full product context.'],
  ['Typography and icons', 'Figma names Inter and the Magicoon icon library.', 'Confirm approved web font and icon distribution files before bundling them for a public deployment.'],
];

export function Review() {
  return <>
    <Intro group="Get started" title="Specification review" description="Open items to confirm before treating the website as the complete design system reference." />
    <Section id="approval-items" title="For your approval">
      <Table headers={['Area', 'Observed in Figma', 'Decision requested']} rows={decisions} />
    </Section>
  </>;
}
