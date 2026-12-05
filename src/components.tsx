import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { metrics, navigation, pipeline, type Deal } from './data'

export function Icon({ name, size }: { name: string; size: number }) {
  return <img className="shrink-0" src={`/figma/${name}.svg`} width={size} height={size} alt="" />
}

export function PrimaryButton({ type = 'button', className = '', ...props }: ComponentProps<'button'>) {
  return <button type={type} className={`primary ${className}`.trim()} {...props} />
}

export function Disclosure({ className, label, children, summary }: { className: string; label: string; children: ReactNode; summary: ReactNode }) {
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
    <summary className="grid place-items-center" aria-label={label}>{summary}</summary>
    {children}
  </details>
}

export function Sidebar({ collapsed, toggle, current, onUnavailable, isPipeline }: { collapsed: boolean; toggle: () => void; current: string; onUnavailable: (label: string) => void; isPipeline: boolean }) {
  const [profileSelected, setProfileSelected] = useState(false)
  const activeId = isPipeline ? current : 'dashboard'

  return <aside className="sidebar flex flex-col" data-collapsed={collapsed}>
    <div className="sidebar-heading">
      <a className="brand flex items-center" href="#dashboard" aria-label="Travel CRM"><Icon name="dashboard-brand" size={32} /><strong>Travel CRM</strong></a>
      <button className="sidebar-toggle grid place-items-center" type="button" onClick={toggle} aria-expanded={!collapsed} aria-controls="sidebar-nav" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><Icon name="da917" size={20} /></button>
    </div>
    <nav id="sidebar-nav" aria-label="Main navigation" className="flex flex-col gap-2.5">
      {navigation.map(([label, icon, id, activeIcon]) => {
        const isActive = id === activeId
        const navIcon = isActive && activeIcon ? activeIcon : icon
        const content = <><Icon name={navIcon} size={20} /><span>{label}</span></>
        const style = 'nav-item flex items-center gap-3 text-left'
        return id
          ? <a className={style} key={label} href={`#${id}`} aria-label={label} aria-current={isActive ? 'page' : undefined} title={label}>{content}</a>
          : <button className={style} key={label} type="button" aria-label={label} title={label} onClick={() => onUnavailable(label)}>{content}</button>
      })}
    </nav>
    <button type="button" className="profile flex items-center text-left" aria-label="Profile" aria-pressed={profileSelected}
      onClick={() => setProfileSelected(selected => !selected)}>
      <span className="avatar"><img src="/figma/93c25.png" alt="" /></span>
      <span className="profile-name">Name</span>
      <Icon name={profileSelected ? '58e06' : 'dashboard-profile-chevron'} size={20} />
    </button>
  </aside>
}

export function Header({ query, onSearch, onCreate, isPipeline, title, subtitle }: { query: string; onSearch: (value: string) => void; onCreate: () => void; isPipeline: boolean; title?: string; subtitle?: string }) {
  return <header className="page-header flex items-center justify-between gap-4">
    <div><h1 tabIndex={title ? -1 : undefined}>{title ?? (isPipeline ? 'Sale Pipeline' : 'Sale Dashboard')}</h1><p>{subtitle ?? (isPipeline ? 'Track and manage your corporate travel opportunities' : 'Overview of your corporate travel sales activities')}</p></div>
    <div className="header-actions flex items-center gap-4">
      <label className="search flex items-center gap-3">{isPipeline && !title ? <span className="pipeline-search-icon" aria-hidden="true" /> : <Icon name="d2bf5" size={20} />}<input type="search" aria-label="Search account, deals, or proposals" placeholder={isPipeline ? 'Search account, deals, or proposals' : 'Search accounts, deals, proposals'} value={query} onChange={event => onSearch(event.target.value)} /></label>
      <Disclosure className="notifications" label="Notifications" summary={<Icon name="c6ec2" size={20} />}>
        <p>No new notifications.</p>
      </Disclosure>
      <PrimaryButton className="flex items-center justify-center gap-1 whitespace-nowrap" onClick={onCreate}><Icon name="a6c7d" size={24} />New Opportunity</PrimaryButton>
    </div>
  </header>
}

type Metric = { title?: string; value: string | number; note: string; icon: string; tone: string }

type MetricCardsProps = { created: number; items?: never } | { items: readonly Metric[]; created?: never }

export function MetricCards({ created = 0, items }: MetricCardsProps) {
  const cards = items ?? metrics.map((metric, index) =>
    index === 0 ? { ...metric, value: Number(metric.value) + created } : metric,
  )

  return <div className="metrics grid gap-4">
    {cards.map(({ title, value, note, icon, tone }) => <article className="metric surface flex items-center" key={title ?? note} data-tone={tone}>
      <span className="metric-icon grid shrink-0 place-items-center"><Icon name={icon} size={26} /></span>
      <div className="flex min-w-0 flex-col gap-[2px]">{title && <h2>{title}</h2>}<strong>{value}</strong><p>{note}</p></div>
    </article>)}
  </div>
}

export function Panel({ id, title, icon, children, destination }: { id: string; title: string; icon: string; children: ReactNode; destination?: string }) {
  const chevron = <Icon name="dashboard-panel-chevron" size={24} />

  return <section id={id} aria-labelledby={`${id}-title`} className="panel surface min-w-0">
    <header className="flex items-center gap-3">
      <Icon name={icon} size={24} />
      <h2 id={`${id}-title`} className="grow">{title}</h2>
      {destination ? <a href={destination} aria-label="Open Sale Pipeline">{chevron}</a> : chevron}
    </header>
    {children}
  </section>
}

const badgeTones = {
  'Travel Request': 'info',
  Proposal: 'neutral',
  'In Progress': 'info',
  Pending: 'warning',
  Scheduled: 'success',
  Confirmed: 'success',
  High: 'danger',
  Medium: 'warning',
  Low: 'success',
} as const

export function Badge({ label }: { label?: keyof typeof badgeTones }) {
  return label ? <span className="badge" data-tone={badgeTones[label]}>{label}</span> : '—'
}

export type Column<Row extends Deal = Deal> = { label: string; width: number; cell: (deal: Row) => ReactNode }
export function DealTable<Row extends Deal>({ label, columns, rows, minWidth }: { label: string; columns: Column<Row>[]; rows: Row[]; minWidth: number }) {
  return <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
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

// Match the four existing Figma legend swatches.
const pipelineSwatches = { '5a61a': '#94E99A', ab87d: '#0048D2', f295b: '#FFE15B', '34c34': '#C16BFF' }

const donutSegments = pipeline.map(([, percentage, icon], index) => ({
  icon,
  percentage,
  offset: pipeline.slice(0, index).reduce((total, [, value]) => total + value, 0),
}))

export function PipelineChart() {
  return <figure className="pipeline-chart" aria-label="Travel pipeline by status">
    <div className="donut">
      <svg viewBox="0 0 162 162" aria-hidden="true">
        <g fill="none" strokeWidth="18" transform="rotate(-90 81 81)">
          {donutSegments.map(({ icon, percentage, offset }) => <circle key={icon} cx="81" cy="81" r="72"
            pathLength="100" stroke={pipelineSwatches[icon]} strokeDasharray={`${percentage - 0.4} ${100 - percentage + 0.4}`}
            strokeDashoffset={-offset} />)}
        </g>
      </svg>
      <div className="donut-label"><strong>4</strong><span>Total<br />Requests</span></div>
    </div>
    <ul className="legend">
      {pipeline.map(([label, percentage, icon]) => <li key={label}>
        <span className="flex items-center gap-1"><Icon name={icon} size={10} />{label}</span>
        <span>{percentage}%</span>
      </li>)}
    </ul>
  </figure>
}
