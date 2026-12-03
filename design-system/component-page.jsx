import { DropdownControl } from './dropdown-control.jsx';
import React, { useState } from 'react';
import { guidance } from './guidance.js';
import { icons, source } from './model.js';
import { Intro, Section, Table } from './shared.jsx';
import { LiveDemo } from './demos.jsx';
import previews from 'virtual:figma-previews';

const images = new Set(previews);
const iconNames = new Map(icons.flatMap(group => group.icons.map(([name, id]) => [id, name])));
// Figma exports the Focus Ring with one pixel of outside stroke on each edge.
const exportBounds = { '2149:433': [135, 36] };
const imagePath = node => node.artwork ?? (node.id.replace(':', '-') + '.png');
const variants = group => group.items.length ? group.items : [group];
const links = [['preview', 'Preview'], ['variants', 'Variants and states'], ['anatomy', 'Anatomy'], ['usage', 'Usage'], ['accessibility-notes', 'Accessibility']];

function Snapshot({ group, variant }) {
  const exact = images.has(imagePath(variant));
  const crop = !exact && images.has(imagePath(group)) && variant.x >= 0 && variant.y >= 0 &&
    variant.x + variant.width <= group.width && variant.y + variant.height <= group.height;
  if ((!exact && !crop) || !variant.width || !variant.height) {
    return <p className="muted">Open this selection in Figma to see the original artwork.</p>;
  }
  const filename = imagePath(exact ? variant : group);
  const outset = crop && /State=Focused/.test(variant.name) && (group.artwork || group.id === '2490:11075') ? 2 : 0;
  const [previewWidth, previewHeight] = (exact ? exportBounds[variant.id] : undefined) ??
    [variant.width + outset * 2, variant.height + outset * 2];
  return <figure className="source-figure">
    <span className="snapshot" style={{
      '--width': previewWidth + 'px', '--ratio': previewWidth + '/' + previewHeight,
      '--sheet': (exact ? 100 : group.width / previewWidth * 100) + '%',
      '--left': (exact ? 0 : (outset - variant.x) / previewWidth * 100) + '%',
      '--top': (exact ? 0 : (outset - variant.y) / previewHeight * 100) + '%',
    }}><img src={window.__travixOfflineImages?.[filename] ?? 'figma/' + filename} alt={variant.name + ' as shown in Figma'} /></span>
  </figure>;
}

function ComponentPreview({ groups }) {
  const [groupIndex, setGroupIndex] = useState(() => Math.max(0, groups.findIndex(group =>
    images.has(imagePath(group)) && group.items.length)));
  const [variantIndex, setVariantIndex] = useState(0);
  const group = groups[groupIndex];
  const variant = variants(group)[variantIndex];
  return <div className={'preview reference-preview' + (variant.width > 360 ? ' wide-preview' : '')}>
    <div className="preview-controls">
      <div><label htmlFor="preview-group">Component set</label>
        <DropdownControl id="preview-group" label="Component set" value={groupIndex} onChange={index => {
          setGroupIndex(index);
          setVariantIndex(0);
        }} options={groups.map((entry, index) => ({
          value: index,
          label: entry.kind === 'example' ? entry.name + ' (example instance)' : (entry.previewLabel ?? entry.name),
        }))} />
      </div>
      <div><label htmlFor="preview-variant">Variant or state</label>
        <DropdownControl id="preview-variant" label="Variant or state" value={variantIndex} onChange={setVariantIndex}
          options={variants(group).map((entry, index) => ({
            value: index,
            label: entry.kind === 'example' ? entry.name + ' (example instance)' : (entry.previewLabel ?? entry.name),
          }))} />
      </div>
    </div>
    <div id="preview-stage" className="stage"><Snapshot group={group} variant={variant} /></div>
    <p className="preview-footer"><a id="preview-source" href={source(variant.id)}>View selected node in Figma</a></p>
  </div>;
}

export function ComponentPage({ item }) {
  const [description, anatomy, doText, dontText, access] = guidance[item.name];
  const inventory = item.groups.flatMap(group => variants(group).map(variant => [
    group.kind === 'example' ? group.name + ' (example instance)' : (group.previewLabel ?? group.name), variant.name, variant.width + ' × ' + variant.height,
    <><a href={source(variant.id)}>View in Figma</a>{group.master && <> · <a href={source(group.master)}>Reusable definition</a></>}</>,
  ]));
  return <>
    <Intro group={item.category} title={item.name} description={description} links={links} />
    <Section id="preview" title="Component preview"><ComponentPreview groups={item.groups} /><LiveDemo name={item.name} /></Section>
    <Section id="variants" title="Variants and states">
      <p className="muted">Source layer names and Figma dimensions in pixels.</p>
      {item.specifications?.map(note => <p key={note}>{note}</p>)}
      <Table headers={['Component set', 'Figma variant or state', 'Width × height', 'Source']} rows={inventory} />
      {item.properties && <>
        <h3 className="preview-spec-heading">Figma properties</h3>
        <Table headers={['Property', 'Type', 'Default', 'Options', 'Source']} rows={item.properties.map(property => [
          <code>{property.key}</code>, property.type,
          property.type === 'INSTANCE_SWAP'
            ? <a href={source(property.defaultValue)}>{iconNames.get(property.defaultValue) ?? property.defaultValue}</a>
            : String(property.defaultValue),
          property.options?.join(', ') ?? '—',
          <a href={source(property.source)}>View in Figma</a>,
        ])} />
      </>}
      {item.bindingNotes && <>
        <h3 className="preview-spec-heading">Variable bindings</h3>
        <Table headers={['Use', 'Figma variable', 'Value', 'Source']} rows={item.bindingNotes.map(([role, name, id, value, node]) => [
          role, <><code>{name}</code><br /><code>{id}</code></>, value,
          <a href={source(node)}>View in Figma</a>,
        ])} />
      </>}
    </Section>
    <Section id="anatomy" title="Anatomy"><div className="panel"><p>{anatomy}</p></div></Section>
    <Section id="usage" title="Usage and examples">
      <p className="muted">Practical examples for review.</p>
      {item.screenExamples && <div className="panel">
        <h3>CRM screen examples</h3>
        {item.screenExamples.map(([note, id]) => <p key={id}>{note} <a href={source(id)}>View source in Figma</a></p>)}
      </div>}
      <div className="grid">
        <div className="panel example do"><h3>Do</h3><p>{doText}</p></div>
        <div className="panel example dont"><h3>Don’t</h3><p>{dontText}</p></div>
      </div>
    </Section>
    <Section id="accessibility-notes" title="Accessibility">
      <div className="callout">{access}</div>
      {item.name === 'Buttons' && <p>White on the source Filled Primary default blue measures 3.68:1. Review this pairing for the reusable 14 px label. <a href="#specification-review">See approval items</a>.</p>}
    </Section>
  </>;
}
