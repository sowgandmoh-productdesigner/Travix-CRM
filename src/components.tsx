import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { navigation, pipeline, type Deal } from './data'

export function Icon({ name, size }: { name: string; size: number }) {
  return <img className="shrink-0" src={`/figma/${name}.svg`} width={size} height={size} alt="" />
}

export function PrimaryButton({ type = 'button', className = '', ...props }: ComponentProps<'button'>) {
  return <button type={type} className={`primary ${className}`.trim()} {...props} />
}

export function CrmFeedback({ tone, title, children, onDismiss, overlay = false }: {
  tone: 'success' | 'error'
  title: string
  children?: ReactNode
  onDismiss: () => void
  overlay?: boolean
}) {
  return <div className="crm-feedback" data-tone={tone} data-overlay={overlay || undefined}>
    <Icon name={`crm-feedback-${tone}`} size={20} />
    <div role={tone === 'error' ? 'alert' : 'status'}><strong>{title}</strong>{children && <p>{children}</p>}</div>
    <button type="button" aria-label="Dismiss message" onClick={onDismiss}>
      <Icon name={tone === 'error' ? 'crm-feedback-error-close' : 'crm-feedback-close'} size={20} />
    </button>
  </div>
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

export function Sidebar({ collapsed, toggle, current, proposalLink, onPipeline, onUnavailable, linkedFrame }: { collapsed: boolean; toggle: () => void; current: string; proposalLink: string; onPipeline: () => void; onUnavailable: (label: string) => void; linkedFrame: boolean }) {
  const [profileSelected, setProfileSelected] = useState(false)

  return <aside className="sidebar flex flex-col" data-collapsed={collapsed}>
    <div className="sidebar-heading">
      <a className="brand flex items-center" href="#dashboard" aria-label="Travel CRM"><Icon name="dashboard-brand" size={32} /><strong>Travel CRM</strong></a>
      <button className="sidebar-toggle grid place-items-center" type="button" onClick={toggle} aria-expanded={!collapsed} aria-controls="sidebar-nav" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
        <Icon name={linkedFrame ? collapsed ? 'dashboard-toggle-expand' : 'dashboard-toggle-collapse' : 'da917'} size={20} />
      </button>
    </div>
    <nav id="sidebar-nav" aria-label="Main navigation" className="flex flex-col gap-2.5">
      {navigation.map(([label, icon, id, activeIcon]) => {
        const href = id === 'proposals' ? proposalLink : id ? `#${id}` : undefined
        const isActive = id === current
        const navIcon = isActive && activeIcon ? activeIcon : icon
        const displayLabel = linkedFrame && id === 'dashboard' ? 'Dashboards' : linkedFrame && id === 'sales-pipeline' ? 'Sales Pipeline' : label
        const content = <><Icon name={navIcon} size={20} /><span>{displayLabel}</span></>
        const style = 'nav-item flex items-center gap-3 text-left'
        return href
          ? <a className={style} key={label} href={href} aria-label={label} aria-current={isActive ? 'page' : undefined} title={label}
              onClick={id === 'sales-pipeline' ? event => {
                if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) onPipeline()
              } : undefined}>{content}</a>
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

export function Header({ query, onSearch, onCreate, isPipeline, title, subtitle, pipelineTitle, searchLabel = 'Search account, deals, or proposals', unavailable = false }: { query: string; onSearch: (value: string) => void; onCreate?: () => void; isPipeline: boolean; title?: string; subtitle?: string; pipelineTitle?: string; searchLabel?: string; unavailable?: boolean }) {
  return <header className="page-header flex items-center justify-between gap-4">
    <div><h1 tabIndex={title ? -1 : undefined}>{title ?? (isPipeline ? pipelineTitle ?? 'Sales Pipeline' : 'Sales Dashboard')}</h1><p>{subtitle ?? (isPipeline ? 'Track and manage your corporate travel opportunities' : 'Overview of your corporate travel sales activities')}</p></div>
    <div className="header-actions flex items-center gap-4">
      <label className="search flex items-center gap-3">{isPipeline && !title ? <span className="pipeline-search-icon" aria-hidden="true" /> : <Icon name="d2bf5" size={20} />}<input type="search" disabled={unavailable} aria-label={searchLabel} placeholder={searchLabel} value={query} onChange={event => onSearch(event.target.value)} /></label>
      <Disclosure className="notifications" label="Notifications" summary={<Icon name="c6ec2" size={20} />}>
        <p>No new notifications.</p>
      </Disclosure>
      {onCreate && <PrimaryButton className="flex items-center justify-center gap-1 whitespace-nowrap" disabled={unavailable} onClick={onCreate}><Icon name="a6c7d" size={24} />New Opportunity</PrimaryButton>}
    </div>
  </header>
}

type Metric = { title?: string; value: string | number; note: string; icon: string; tone: string }

export function MetricCards({ items }: { items: readonly Metric[] }) {
  return <div className="metrics grid gap-4">
    {items.map(({ title, value, note, icon, tone }) => <article className="metric surface flex items-center" key={title ?? note} data-tone={tone}>
      <span className="metric-icon grid shrink-0 place-items-center"><Icon name={icon} size={26} /></span>
      <div className="flex min-w-0 flex-col gap-[2px]">{title && <h2>{title}</h2>}<strong>{value}</strong><p>{note}</p></div>
    </article>)}
  </div>
}

export function Panel({ id, title, icon, children, destination, actionLabel = 'Open Sale Pipeline', hideDecorativeChevron = false }: { id: string; title: string; icon: string; children: ReactNode; destination?: string; actionLabel?: string; hideDecorativeChevron?: boolean }) {
  const chevron = <Icon name="dashboard-frame-chevron" size={20} />

  return <section id={id} aria-labelledby={`${id}-title`} className="panel surface min-w-0">
    <header className="flex items-center gap-3">
      <Icon name={icon} size={20} />
      <h2 id={`${id}-title`} className="grow">{title}</h2>
      {destination ? <a href={destination} aria-label={actionLabel}>{chevron}</a> : !hideDecorativeChevron && chevron}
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

export type Column<Row extends Deal = Deal> = { label: string; accessibleLabel?: string; width: number; wrap?: boolean; cell: (deal: Row) => ReactNode }
export function DealTable<Row extends Deal>({ label, columns, rows, minWidth }: { label: string; columns: Column<Row>[]; rows: Row[]; minWidth: number }) {
  return <div className="table-scroll" role="region" aria-label={label} tabIndex={0}>
    <table aria-label={label} style={{ minWidth }}>
      <colgroup>{columns.map(({ width }, index) => <col key={index} style={{ width: `${width}%` }} />)}</colgroup>
      <thead><tr>{columns.map(({ label, accessibleLabel }, index) => <th key={index} scope="col" aria-label={accessibleLabel}>{label}</th>)}</tr></thead>
      <tbody>{rows.length ? rows.map(deal => <tr key={deal.id}>
        {columns.map(({ cell, wrap }, columnIndex) => {
          const value = cell(deal)
          return <td key={columnIndex}><span className="cell-content" data-wrap={wrap || undefined} title={typeof value === 'string' ? value : undefined}>{value}</span></td>
        })}
      </tr>) : <tr><td colSpan={columns.length}>No matching opportunities.</td></tr>}</tbody>
    </table>
  </div>
}

// Match the four existing Figma legend swatches.
const pipelineSwatches = { '5a61a': '#94E99A', ab87d: '#0048D2', f295b: '#FFE15B', '34c34': '#C16BFF' }

export function PipelineChart({ deals }: { deals: readonly Deal[] }) {
  const counts = [
    deals.filter(deal => deal.stage === 'Won').length,
    deals.filter(deal => ['Qualified', 'Proposal', 'Negotiation'].includes(deal.stage)).length,
    deals.filter(deal => deal.stage === 'New Inquiry').length,
    deals.filter(deal => deal.stage === 'Lost').length,
  ]
  let prior = 0
  const segments = pipeline.map(([label, icon], index) => {
    const count = counts[index]
    const percentage = deals.length ? 100 * count / deals.length : 0
    const offset = prior
    prior += percentage
    return { label, icon, percentage, offset, gap: Math.min(0.4, percentage / 2) }
  })
  return <figure className="pipeline-chart" aria-label="Travel pipeline by status">
    <div className="donut">
      <svg viewBox="0 0 162 162" aria-hidden="true">
        <g fill="none" strokeWidth="17.8059" transform="rotate(-90 81 81)">
          {segments.filter(({ percentage }) => percentage > 0).map(({ label, icon, percentage, offset, gap }) => <circle key={icon} cx="81" cy="81" r="72.09705"
            data-category={label} pathLength="100" stroke={pipelineSwatches[icon]} strokeDasharray={`${percentage - gap} ${100 - percentage + gap}`}
            strokeDashoffset={-offset} />)}
        </g>
      </svg>
      <div className="donut-label"><strong>{deals.length}</strong><span>Total<br />Requests</span></div>
    </div>
    <ul className="legend">
      {segments.map(({ label, percentage, icon }) => <li key={label}>
        <span className="flex items-center gap-1"><Icon name={icon} size={10} />{label}</span>
        <span>{percentage > 0 && percentage < 1 ? '<1' : Math.round(percentage)}%</span>
      </li>)}
    </ul>
  </figure>
}
