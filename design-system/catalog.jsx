import React, { useState } from 'react';
import { icons, source } from './model.js';
import { definitions, effectStyles, textStyles, tokens } from './reference.js';
import { Intro, Section, Table } from './shared.jsx';

const categories = [
  ['colour', 'Colour', item => Object.keys(item.values).some(value => value.startsWith('#'))],
  ['type', 'Typography', item => /typography|^body\/|^title\/|^label\/|^headline\/|^dispaly\/|fontname/i.test(item.name)],
  ['space', 'Spacing and shape', item => /gap|padding|radius|spacing|^space\//i.test(item.name)],
];
const tokenGroups = [...categories, ['other', 'Other tokens', item => !categories.some(([, , matches]) => matches(item))]];
const iconCount = icons.reduce((sum, group) => sum + group.icons.length, 0);

function TokenSources({ item, value, ids }) {
  const inputs = item.bindings.filter(binding => String(binding.value) === value);
  if (!inputs.length) return <><a href={source(ids[0])}>{'Figma node ' + ids[0]}</a><br />{item.status}</>;
  const previous = item.previousValues?.[value]?.[0];
  return <ul className="token-sources">{inputs.map(({ id, node, scope }) => {
    const definition = definitions.get(id);
    return <li key={scope + id}>
      <a href={source(node)}>{scope}</a>{definition?.collection ? ' · ' + definition.collection : ''}
      <br /><code>{id}</code>
      {definition?.modes?.map(mode => <React.Fragment key={mode.id}>
        <br />{mode.name || mode.id}{mode.value?.type === 'VARIABLE_ALIAS' &&
          <> · Alias <code>{definitions.get(mode.value.id)?.name ?? mode.value.id}</code></>}
      </React.Fragment>)}
    </li>;
  })}
    {previous && !inputs.some(input => input.node === previous) &&
      <li><a href={source(previous)}>Previous catalogue reference</a></li>}
  </ul>;
}

const formatLength = length => length.unit === 'AUTO' ? 'Auto' : length.value + (length.unit === 'PERCENT' ? '%' : ' px');
const matchesQuery = (item, query) => item.name.toLowerCase().includes(query);

function TextStyleTable({ query }) {
  const rows = textStyles.filter(style => matchesQuery(style, query)).map(style => [
    style.name,
    style.font.family + ' ' + style.font.style,
    style.size + ' px / ' + formatLength(style.lineHeight),
    formatLength(style.letterSpacing),
    <code>{style.id}</code>,
  ]);
  return rows.length ? <><h3>Figma text styles</h3><Table headers={['Style', 'Typeface', 'Size / line height', 'Letter spacing', 'Style ID']} rows={rows} /></> : null;
}

function EffectStyleTable({ query }) {
  const rows = effectStyles.filter(style => matchesQuery(style, query)).map(style => [
    style.name,
    <ul className="token-sources">{style.effects.map((effect, index) => <li key={index}>
      {effect.type.replaceAll('_', ' ').toLowerCase()}
      {effect.color && ' · ' + 'rgba(' + ['r', 'g', 'b'].map(key => Math.round(effect.color[key] * 255)).join(', ') + ', ' + Number(effect.color.a.toFixed(3)) + ')'}
      {effect.offset && ' · offset ' + effect.offset.x + ', ' + effect.offset.y + ' px'}
      {' · blur ' + effect.radius + ' px'}
      {effect.spread != null && ' · spread ' + effect.spread + ' px'}
    </li>)}</ul>,
    <code>{style.id}</code>,
  ]);
  return rows.length ? <Section id="elevation" title="Elevation styles"><Table headers={['Style', 'Effects', 'Style ID']} rows={rows} /></Section> : null;
}

export function TokenPage() {
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLowerCase();
  const filtered = tokens.filter(item => matchesQuery(item, query) ||
    Object.keys(item.values).some(value => value.toLowerCase().includes(query)) ||
    item.bindings.some(binding => binding.id.toLowerCase().includes(query)));
  const results = tokenGroups.flatMap(([id, title, matches]) => {
    const rows = filtered.filter(matches).flatMap(item => Object.entries(item.values).map(([value, ids]) => [
      <code>{item.name}</code>,
      <>{/^#[\da-f]{6}$/i.test(value) && <span className="swatch" aria-hidden="true" style={{ background: value }} />}<code>{value}</code></>,
      <TokenSources item={item} value={value} ids={ids} />,
    ]));
    const stylesMatch = id === 'type' && textStyles.some(style => matchesQuery(style, query));
    return rows.length || stylesMatch ? [<Section key={id} id={id} title={title}>
      {rows.length > 0 && <Table headers={['Token', 'Observed value', 'Source']} rows={rows} />}
      {stylesMatch && <TextStyleTable query={query} />}
    </Section>] : [];
  });
  const elevation = effectStyles.some(style => matchesQuery(style, query));
  return <>
    <Intro group="Foundations" title="Design tokens" description="Figma variable values, source bindings, text styles and effect styles. Library and CRM screen bindings are labelled where they differ." links={categories} />
    <section>
      <label htmlFor="token-filter">Filter tokens</label>
      <input id="token-filter" className="token-filter" type="search" placeholder="Name or value" value={filter} onChange={event => setFilter(event.target.value)} />
      <div id="token-results">
        {results.length || elevation ? <>{results}{elevation && <EffectStyleTable query={query} />}</> : <p>No matching tokens.</p>}
      </div>
    </section>
  </>;
}

export function IconPage() {
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLowerCase();
  const results = icons.flatMap(group => {
    const entries = group.icons.filter(([name]) => name.toLowerCase().includes(query));
    return entries.length ? [<details key={group.id} className="icon-group" open={Boolean(query)}>
      <summary>{group.name} ({entries.length})</summary>
      <ul className="icon-list">{entries.map(([name, id, width, height]) => <li key={id}>
        <a href={source(id)}>{name}</a><br /><small>{width} × {height}</small>
      </li>)}</ul>
    </details>] : [];
  });
  return <>
    <Intro group="Foundations" title="Iconography" description={iconCount + ' named Magicoon entries grouped as shown on the Figma icon page.'} />
    <section>
      <label htmlFor="icon-filter">Filter by icon name</label>
      <input id="icon-filter" className="token-filter" type="search" placeholder="Search icons" value={filter} onChange={event => setFilter(event.target.value)} />
      <div id="icon-results" key={query}>{results.length ? results : <p>No matching icons.</p>}</div>
    </section>
    <p className="callout">Give a standalone icon control an accessible name. Hide decorative icons from assistive technology when adjacent text conveys the same meaning.</p>
  </>;
}
