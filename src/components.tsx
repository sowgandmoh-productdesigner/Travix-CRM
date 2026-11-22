import { useEffect, useRef, type ReactNode } from 'react'
import { metrics, navigation, pipeline, type Deal } from './data'

export function Icon({ name, size }: { name: string; size: number }) {
  return <img className="shrink-0" src={`/figma/${name}.svg`} width={size} height={size} alt="" />
}

function Disclosure({ className, label, children, summary }: { className: string; label: string; children: ReactNode; summary: ReactNode }) {
  const details = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (details.current?.open && !event.composedPath().includes(details.current)) details.current.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [])
  return <details ref={details} className={className} onKeyDown={event => {
    if (event.key !== 'Escape' || !event.currentTarget.open) return
    event.stopPropagation()
    event.currentTarget.open = false
    event.currentTarget.querySelector('summary')?.focus()
  }}>
    <summary className={className === 'profile' ? 'flex items-center' : 'grid place-items-center'} aria-label={label}>{summary}</summary>
    {children}
  </details>
}

export function Sidebar({ collapsed, toggle, current, onUnavailable }: { collapsed: boolean; toggle: () => void; current: string; onUnavailable: (label: string) => void }) {
  return <aside className="sidebar flex flex-col" data-collapsed={collapsed}>
    <a className="brand flex items-center" href="#dashboard"><Icon name="5e278" size={32} /><strong>Travel CRM</strong></a>
    <button className="sidebar-toggle grid place-items-center" onClick={toggle} aria-expanded={!collapsed} aria-controls="sidebar-nav" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><Icon name="da917" size={20} /></button>
    <nav id="sidebar-nav" aria-label="Main navigation" className="flex flex-col gap-2.5">
      {navigation.map(([label, icon, id]) => {
        const content = <><Icon name={icon} size={20} /><span>{label}</span></>
        const style = 'nav-item flex items-center gap-3 text-left'
        return id
          ? <a className={style} key={label} href={`#${id}`} aria-label={label} aria-current={id === current ? 'location' : undefined} title={label}>{content}</a>
          : <button className={style} key={label} type="button" aria-label={label} title={label} onClick={() => onUnavailable(label)}>{content}</button>
      })}
    </nav>
    <Disclosure className="profile" label="Profile" summary={<><div className="avatar"><img src="/figma/93c25.png" alt="" /></div><span>Name</span><div className="profile-closed"><Icon name="162b7" size={20} /></div><div className="profile-open"><Icon name="58e06" size={20} /></div></>}>
      <p className="profile-popover">Name · Travel CRM</p>
    </Disclosure>
  </aside>
}

export function Header({ query, onSearch, onCreate, isPipeline }: { query: string; onSearch: (value: string) => void; onCreate: () => void; isPipeline: boolean }) {
  return <header className="page-header flex items-center justify-between gap-4">
    <div><h1>{isPipeline ? 'Sale Pipeline' : 'Sale Dashboard'}</h1><p>{isPipeline ? 'Track and manage your corporate travel opportunities' : 'Overview of your corporate travel sales activities'}</p></div>
    <div className="header-actions flex items-center gap-4">
      <label className="search flex items-center gap-3"><Icon name="d2bf5" size={28} /><input type="search" aria-label="Search account, deals, or proposals" placeholder="Search account, deals, or proposals" value={query} onChange={event => onSearch(event.target.value)} /></label>
      <Disclosure className="notifications" label="Notifications" summary={<Icon name="c6ec2" size={20} />}>
        <p>No new notifications.</p>
      </Disclosure>
      <button className="primary flex items-center justify-center gap-1 whitespace-nowrap" onClick={onCreate}><Icon name="a6c7d" size={24} />New Opportunity</button>
    </div>
  </header>
}

export function MetricCards({ created }: { created: number }) {
  return <div className="metrics grid gap-4">
    {metrics.map(({ title, value, note, icon, tone }, index) => <article className="metric surface flex items-center" key={title} data-tone={tone}>
      <span className="metric-icon grid shrink-0 place-items-center"><Icon name={icon} size={26} /></span>
      <div className="flex min-w-0 flex-col gap-[2px]"><h2>{title}</h2><strong>{index === 0 ? 12 + created : value}</strong><p>{note}</p></div>
    </article>)}
  </div>
}

export function Panel({ id, title, icon, children, destination }: { id: string; title: string; icon: string; children: ReactNode; destination?: string }) {
  return <section id={id} aria-labelledby={`${id}-title`} className="panel surface min-w-0">
    <header className="flex items-center gap-3"><Icon name={icon} size={24} /><h2 id={`${id}-title`} className="grow">{title}</h2>{destination ? <a href={destination} aria-label="Open Sale Pipeline"><Icon name="aac59" size={24} /></a> : <Icon name="aac59" size={24} />}</header>
    {children}
  </section>
}

export function Badge() {
  return <span className="badge">Text</span>
}

export type Column = { label: string; width: number; cell: (deal: Deal) => ReactNode }
export function DealTable({ label, columns, rows, minWidth, framed = true }: { label: string; columns: Column[]; rows: Deal[]; minWidth: number; framed?: boolean }) {
  return <div className={`table-scroll ${framed ? 'framed' : ''}`} role="region" aria-label={label} tabIndex={0}>
    <table aria-label={label} style={{ minWidth }}>
      <colgroup>{columns.map(({ width }, index) => <col key={index} style={{ width: `${width}%` }} />)}</colgroup>
      <thead><tr>{columns.map(({ label }, index) => <th key={index} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map(deal => <tr key={deal.id}>
        {columns.map(({ cell }, columnIndex) => {
          const value = cell(deal)
          return <td key={columnIndex}><span className="cell-content" title={typeof value === 'string' ? value : undefined}>{value}</span></td>
        })}
      </tr>) : <tr><td colSpan={columns.length}>No matching opportunities.</td></tr>}</tbody>
    </table>
  </div>
}

export function PipelineChart() {
  return <figure className="pipeline-chart">
    <div className="flex items-center justify-between gap-3">
      <div className="donut grid place-items-center">
        {['d81aa', 'b8e11', '6ca1d'].map(layer => <img className="absolute inset-0" key={layer} src={`/figma/${layer}.svg`} alt="" />)}
        <div className="relative text-center">4<span>Total<br />Deals</span></div>
      </div>
      <ul className="legend">
        {pipeline.map(([label, percentage, icon]) => <li key={label}><div className="flex items-center justify-between gap-1"><span className="flex items-center gap-1"><Icon name={icon} size={10} />{label}</span><span aria-label={`${percentage} percent`}>%{percentage}</span></div><img src="/figma/899f2.svg" width="136" height="1" alt="" /></li>)}
      </ul>
    </div>
    <figcaption>Shows deal distribution by category, percentage, and total.</figcaption>
  </figure>
}
