import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { componentIndex, componentPages, pages, source } from './model.js';
import { ComponentPage } from './component-page.jsx';
import { TokenPage, IconPage } from './catalog.jsx';
import { Overview, Foundations, Accessibility, Review } from './documentation.jsx';
import './styles.css';
import './presentation.css';

const routePages = {
  overview: Overview, foundations: Foundations, accessibility: Accessibility,
  'specification-review': Review, 'design-tokens': TokenPage, iconography: IconPage,
};
const sources = { foundations: '2302:3084', iconography: '2045:667', 'design-tokens': '2302:2748' };
const readRoute = () => {
  const [page, anchor] = location.hash.slice(1).split('/');
  return { page: page || 'overview', anchor };
};

function Sidebar({ page, open, onEscape, onCurrentPage }) {
  const [filter, setFilter] = useState('');
  const query = filter.trim().toLowerCase();
  const matches = label => label.toLowerCase().includes(query);
  const hasMatches = groups => Object.values(groups).some(entries => entries.some(([, label]) => matches(label)));
  const renderGroups = (groups, Heading) => Object.entries(groups).map(([group, entries]) =>
    <div key={group} className="nav-group" hidden={!entries.some(([, label]) => matches(label))}>
      <Heading>{group}</Heading>
      {entries.map(([id, label]) => <a key={id} href={'#' + id}
        hidden={!matches(label)} aria-current={id === page ? 'page' : undefined}
        onClick={event => { if (event.currentTarget.hash === location.hash) onCurrentPage(); }}>{label}</a>)}
    </div>);
  return <aside id="sidebar" className={'sidebar' + (open ? ' open' : '')}
    onKeyDown={event => { if (open && event.key === 'Escape') onEscape(); }}>
    <label htmlFor="nav-filter">Find a page</label>
    <input id="nav-filter" type="search" placeholder="Search documentation" value={filter} onChange={event => setFilter(event.target.value)} />
    <nav id="navigation" aria-label="Documentation">
      {renderGroups(pages, 'h2')}
      <div className="nav-group nav-components" hidden={!hasMatches(componentPages)}>
        <h2>Components</h2>
        {renderGroups(componentPages, 'h3')}
      </div>
    </nav>
    <p id="nav-empty" hidden={hasMatches(pages) || hasMatches(componentPages)}>No matching pages.</p>
  </aside>;
}

function App() {
  const [route, setRoute] = useState(() => ({ ...readRoute(), revision: 0 }));
  const [open, setOpen] = useState(false);
  const main = useRef(null);
  const menu = useRef(null);
  const { page, anchor, revision } = route;
  const item = componentIndex.get(page);
  const Page = Object.hasOwn(routePages, page) ? routePages[page] : Overview;
  const title = item?.name ?? Object.values(pages).flat().find(([id]) => id === page)?.[1] ?? 'Overview';

  useEffect(() => {
    const onHashChange = () => {
      const next = readRoute();
      if (next.page === 'main') {
        main.current.focus();
        return;
      }
      setOpen(false);
      setRoute(current => ({ ...next, revision: current.revision + 1 }));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useLayoutEffect(() => {
    document.title = title + ' · Travel CRM Design System';
    if (revision) main.current.focus({ preventScroll: true });
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
    else if (revision) window.scrollTo(0, 0);
  }, [anchor, revision, title]);

  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="topbar">
      <a className="brand" href="#overview"><span className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></span> Travel CRM <span className="brand-divider" /> <span className="brand-sub">Design System</span></a>
      <div className="top-actions">
        <button id="menu" ref={menu} type="button" aria-controls="sidebar" aria-expanded={open} onClick={() => setOpen(value => !value)}>Menu</button>
        <a id="source" href={source(item?.id ?? (Object.hasOwn(sources, page) ? sources[page] : '2304:2381'))}>View Figma</a>
      </div>
    </header>
    <div className="layout">
      <Sidebar page={page} open={open}
        onEscape={() => { setOpen(false); menu.current.focus(); }}
        onCurrentPage={() => { setOpen(false); main.current.focus(); }} />
      <main id="main" ref={main} tabIndex={-1}>
        {item ? <ComponentPage key={revision} item={item} /> : <Page key={revision} />}
      </main>
    </div>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
