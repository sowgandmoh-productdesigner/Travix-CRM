import { useLayoutEffect, useRef, useState, type MouseEvent, type Ref, type RefObject, type CSSProperties, type ReactNode } from 'react'
import { DealTable, Disclosure, Icon, MetricCards, PrimaryButton, type Column } from './components'
import { Dropdown } from './Dropdown'
import type { Deal, DealActivity } from './data'
import { dealValue, formatCrmDate, getDealDueDate, isOpenDeal, openPipelineValue, owners, stages, type PipelineStage } from './prototype-data'

const wholeCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 })
const decimalCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'CAD', currencyDisplay: 'narrowSymbol' })
const currency = { format: (value: number) => (Number.isInteger(value) ? wholeCurrency : decimalCurrency).format(value) }
export const proposalScope = 'Proposals'
export const proposalPipelinePath = 'sales-pipeline?scope=proposals'
const dealScopes = ['All deals', 'My deals', 'High priority', proposalScope]
const pipelineViews = [['Board', 'pipeline-board'], ['List', '23faa']] as const

export type PipelinePreferences = { view: 'Board' | 'List'; scope: string; travelType: string; sort: string }

export function matchesPipelineScope(deal: Deal, scope: string) {
  return (scope !== 'My deals' || deal.owner === 'PK') &&
    (scope !== 'High priority' || deal.priority === 'High')
}

export function matchesPipelineTravelType(deal: Deal, travelType: string) {
  return travelType === 'All' || deal.travelType === travelType
}

function PipelineDealCard({ deal, onDetails }: { deal: Deal; onDetails: (deal: Deal) => void }) {
  return <button type="button" className="surface pipeline-deal" data-deal-id={deal.id} onClick={() => onDetails(deal)} aria-label={`View details for ${deal.company}`}>
    <span className="pipeline-deal-tags flex justify-between">
      {deal.travelType && <span className="pipeline-tag">{deal.travelType}</span>}
      {deal.priority && <span className="pipeline-priority ml-auto" data-priority={deal.priority}>{deal.priority}</span>}
    </span>
    <strong className="pipeline-deal-name">{deal.company}</strong>
    <span className="flex items-center justify-between gap-1">
      <strong>{deal.value ?? 'Unavailable'}</strong>
      {deal.travellers !== undefined && <span className="flex items-center gap-1" aria-label={`${deal.travellers} travellers`}><Icon name="pipeline-travellers" size={20} />{deal.travellers}</span>}
    </span>
    {deal.destination && <span className="pipeline-destination flex items-start gap-1">
      <Icon name="pipeline-location" size={20} />
      <span>{deal.destination}{deal.travel && <small>{deal.travel}</small>}</span>
    </span>}
    {deal.task && <span className="pipeline-next flex items-center gap-2">
      {deal.owner && <span className="owner-avatar">{deal.owner}</span>}
      <span><strong>{deal.task}</strong>{deal.timing && <small>{deal.timing}</small>}</span>
    </span>}
  </button>
}

export function SalesPipeline({ allDeals, createdDeals, sentProposals, matches, query, clearSearch, onDetails, onCreate, preferences, onPreferencesChange, boardPosition, networkError, onRetry }: {
  allDeals: Deal[]
  createdDeals: Deal[]
  sentProposals: Readonly<Record<string, unknown>>
  networkError: boolean
  onRetry: () => void
  matches: (deal: Deal) => boolean
  query: string
  clearSearch: () => void
  onDetails: (deal: Deal) => void
  onCreate: (stage?: string) => void
  preferences: PipelinePreferences
  onPreferencesChange: (preferences: PipelinePreferences) => void
  boardPosition: RefObject<number>
}) {
  const { view, scope, travelType, sort } = preferences
  const emptyBaseline = import.meta.env.MODE === 'test' ? sessionStorage.getItem('travix-test-pipeline-empty') : null
  const dataset = emptyBaseline === null ? allDeals : createdDeals.slice(Number(emptyBaseline))
  const board = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (view === 'Board') board.current?.scrollTo({ left: boardPosition.current })
  }, [view, boardPosition])
  const travelTypes = [...new Set(dataset.flatMap(deal => deal.travelType ? [deal.travelType] : []))].sort()
  const creationOrder = new Map(createdDeals.map((deal, index) => [deal.id, index]))
  const rows = dataset.filter(deal =>
    matches(deal) &&
    matchesPipelineScope(deal, scope) &&
    (scope !== proposalScope || Object.hasOwn(sentProposals, deal.id) || ['Qualified', 'Proposal', 'Negotiation'].includes(deal.stage)) &&
    matchesPipelineTravelType(deal, travelType)
  ).sort((first, second) => {
    if (sort === 'Company') return first.company.localeCompare(second.company)
    if (sort === 'Newest first') {
      const newestFirst = (creationOrder.get(second.id) ?? -1) - (creationOrder.get(first.id) ?? -1)
      if (newestFirst) return newestFirst
    }
    return dealValue(second.value) - dealValue(first.value)
  })
  const stageGroups = stages.map(stage => ({ ...stage, deals: rows.filter(deal => deal.stage === stage.name) }))
  const overviewDeals = scope === proposalScope ? rows : dataset
  const overviewGroups = scope === proposalScope ? stageGroups
    : stages.map(stage => ({ ...stage, deals: overviewDeals.filter(deal => deal.stage === stage.name) }))
  const emptyState = networkError ? {
    title: 'Unable to load opportunities', copy: 'Please check your internet connection and try again.', icon: 'network', actionIcon: 'retry', action: 'Try Again', run: onRetry,
  } : !dataset.length ? {
    title: 'No opportunities yet', copy: 'Create your first opportunity to start building your sales pipeline.', icon: 'briefcase', actionIcon: 'plus', action: 'New Opportunity', run: () => onCreate(),
  } : !rows.length && query.trim() ? {
    title: 'No results found', copy: "We couldn't find any opportunities matching your search. Try a different search term.", icon: 'search', action: 'Clear Search', run: clearSearch,
  } : !rows.length ? {
    title: 'No matching opportunities', copy: 'No opportunities match your selected filters. Try adjusting or clearing your filters.', icon: 'filter',
    action: 'Clear Filters', run: () => onPreferencesChange({ ...preferences, scope: 'All deals', travelType: 'All' }),
  } : undefined
  const pipelineMetrics = [
    { value: networkError ? '—' : overviewDeals.filter(isOpenDeal).length, note: 'Open Opportunities', icon: '7f05c', tone: 'blue' },
    { value: networkError ? '—' : currency.format(openPipelineValue(overviewDeals)), note: 'Total Pipeline Value', icon: '1aeac', tone: 'yellow' },
    { value: '—', note: 'Avg Sales Cycle', icon: '95a2c', tone: 'purple' },
    { value: networkError || !overviewDeals.length ? '—' : `${Math.round(overviewDeals.filter(deal => deal.stage === 'Won').length / overviewDeals.length * 100)}%`, note: 'Won share', icon: '3e55e', tone: 'green' },
  ]
  const columns: Column[] = [
    { label: 'Company', width: 25, cell: deal => deal.company },
    { label: 'Opportunity', width: 30, cell: deal => deal.opportunity },
    { label: 'Stage', width: 15, cell: deal => deal.stage },
    { label: 'Deal value', width: 12, cell: deal => deal.value ?? 'Unavailable' },
    { label: 'Action', width: 18, cell: deal => <button type="button" className="details-link" data-deal-id={deal.id} onClick={() => onDetails(deal)}>View Details</button> },
  ]

  return <>
    {!networkError && <MetricCards items={pipelineMetrics} />}
    {!networkError && dataset.length > 0 && <section className="surface pipeline-overview" aria-labelledby="pipeline-overview-title">
      <h2 id="pipeline-overview-title">Deal Overview</h2>
      <div className="pipeline-stage-bar" aria-hidden="true">
        {overviewGroups.filter(stage => stage.deals.length > 0).map(({ name, color, deals }) =>
          <span key={name} style={{ backgroundColor: color, flexGrow: deals.length }} />,
        )}
      </div>
      <div className="pipeline-overview-meta">
        <ul className="pipeline-stage-legend">
          {overviewGroups.map(({ name, icon, deals }) =>
            <li className="flex items-center gap-2" key={name}><Icon name={icon} size={10} />{name}<strong>{deals.length}</strong></li>,
          )}
        </ul>
        <p>{overviewDeals.length} {scope === proposalScope ? 'matching' : 'total'} {overviewDeals.length === 1 ? 'opportunity' : 'opportunities'} · share of deals by stage</p>
      </div>
    </section>}
    {!networkError && dataset.length > 0 && <div className="pipeline-controls flex flex-wrap items-center gap-3" aria-label="Pipeline filters">
      <div className="pipeline-segment flex" role="group" aria-label="Pipeline view">
        {pipelineViews.map(([label, icon]) => <button key={label} type="button" aria-pressed={view === label} onClick={() => onPreferencesChange({ ...preferences, view: label })}>
          <span className="pipeline-tab-icon" aria-hidden="true" style={{ maskImage: `url(/figma/${icon}.svg)` }} />{label}
        </button>)}
      </div>
      <div className="pipeline-selects flex flex-wrap gap-3">
        <Dropdown variant="filter" className="pipeline-travel-type" label="Travel type" value={travelType} options={['All', ...travelTypes]} onChange={value => onPreferencesChange({ ...preferences, travelType: value })} />
        <Dropdown variant="filter" className="pipeline-sort" label="Sort" value={sort} options={['Newest first', 'Deal value', 'Company']} onChange={value => onPreferencesChange({ ...preferences, sort: value })} leadingControl={
          <Disclosure className="pipeline-scope" label={scope === 'All deals' ? 'Filter deals' : `Filter deals, ${scope} selected`} summary={<span className="pipeline-scope-icon" data-filtered={scope !== 'All deals'}><Icon name="pipeline-filter" size={20} /></span>}>
            <div className="pipeline-scope-menu surface" role="group" aria-label="Deal scope">
              {dealScopes.map(label => <button key={label} type="button" aria-pressed={scope === label} onClick={event => {
                onPreferencesChange({ ...preferences, scope: label })
                const details = event.currentTarget.closest('details')
                if (details) {
                  details.open = false
                  details.querySelector('summary')?.focus()
                }
              }}>{label}</button>)}
            </div>
          </Disclosure>
        } />
      </div>
    </div>}
    {emptyState ? <section className="pipeline-result-state" data-result={emptyState.icon} aria-labelledby="pipeline-result-title">
      <span className="pipeline-result-icon"><Icon name={`pipeline-empty-${emptyState.icon}`} size={24} /></span>
      <div role="status"><h2 id="pipeline-result-title">{emptyState.title}</h2><p>{emptyState.copy}</p></div>
      <PrimaryButton onClick={emptyState.run}>{emptyState.actionIcon === 'plus' && <Icon name="pipeline-empty-plus" size={24} />}
        {emptyState.action}{emptyState.actionIcon === 'retry' && <Icon name="pipeline-empty-retry" size={24} />}</PrimaryButton>
    </section> : view === 'List' ? <div className="surface min-w-0 p-4"><DealTable label="Pipeline deals" columns={columns} rows={rows} minWidth={650} /></div> : <>
      <div ref={board} className="pipeline-board-scroll" tabIndex={0} role="region" aria-label="Sale Pipeline board"
        onScroll={event => { boardPosition.current = event.currentTarget.scrollLeft }}>
        <div className="pipeline-board">
          {stageGroups.map(({ name, icon, probability, color, deals }) =>
            <section key={name} className="pipeline-stage" style={{ '--stage-color': color } as CSSProperties} aria-label={name}>
              <header>
                <div className="flex items-center gap-2">
                  <Icon name={icon} size={10} /><h2>{name}</h2><span>{deals.length}</span>
                  <button className="stage-add ml-auto grid place-items-center" type="button" aria-label={`New opportunity in ${name}`} onClick={() => onCreate(name)}><Icon name="pipeline-add" size={20} /></button>
                </div>
                <div className="flex flex-wrap justify-between gap-1"><strong>{currency.format(deals.reduce((sum, deal) => sum + dealValue(deal.value), 0))}</strong><span>{probability}% win prob.</span></div>
              </header>
              {deals.map(deal => <PipelineDealCard key={deal.id} deal={deal} onDetails={onDetails} />)}
            </section>,
          )}
        </div>
      </div>
    </>}
  </>
}

const activityTime = new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
})

function DrawerActivityItem({ title, detail, current = false }: DealActivity & { current?: boolean }) {
  const timestamp = detail && /^\d{4}-\d{2}-\d{2}T/.test(detail) ? Date.parse(detail) : NaN
  const description = detail && /^(?:Just now|\d+ (?:minute|hour|day|week|month|year)s? ago)$/i.test(detail) ? 'Time unavailable' : detail
  return <li className="drawer-activity-item flex items-start" aria-current={current ? 'step' : undefined}>
    <img src={current ? '/figma/deal-activity-current.svg' : '/figma/deal-activity-history.svg'} width={16} height={20} alt="" className="shrink-0" />
    <div><strong>{title}</strong>{description && <p className="text-muted">
      {Number.isFinite(timestamp) ? <time dateTime={detail}>{activityTime.format(timestamp)}</time> : description}
    </p>}</div>
  </li>
}

function isDrawerBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom
}

export function DealPanel({ dialog, deal, onMove, onDismiss, onOpenFullDetails, onCreateProposal }: {
  dialog: Ref<HTMLDialogElement>
  deal?: Deal
  onMove: (deal: Deal, stage: PipelineStage) => void
  onDismiss: () => void
  onOpenFullDetails: (deal: Deal) => void
  onCreateProposal: (deal: Deal) => void
}) {
  const body = useRef<HTMLDivElement>(null)
  const detailsButton = useRef<HTMLButtonElement>(null)
  const pressedBackdrop = useRef(false)
  const stage = stages.find(item => item.name === deal?.stage)
  const nextStage = stage?.next
  const ownerName = deal?.owner && (owners[deal.owner] ?? deal.owner)
  const dueDate = getDealDueDate(deal)
  const dueLabel = dueDate ? `Due ${formatCrmDate(dueDate)}` : undefined
  const nextStepDetails = [dueLabel, ownerName].filter(Boolean).join(' · ')
  const activity = deal?.activity ?? []
  const fields: [string, ReactNode][] = [
    ['Deal value', deal?.value],
    ['Weighted value', stage && deal?.value ? currency.format(dealValue(deal.value) * stage.probability / 100) : undefined],
    ['Travelers', deal?.travellers === undefined ? undefined : `${deal.travellers} people`],
    ['Travel type', deal?.travelType],
    ['Destination', deal?.destination],
    ['Travel dates', deal?.travel],
    ['Primary contact', deal?.primaryContact && <>
      {deal.primaryContact.name}
      {deal.primaryContact.role && <small className="drawer-contact-role">{deal.primaryContact.role}</small>}
    </>],
    ['Account owner', deal?.owner && <span className="drawer-owner flex items-center">
      <span className="owner-avatar" aria-hidden="true">{deal.owner}</span>{ownerName}
    </span>],
  ]

  return <dialog ref={dialog} className="deal-drawer" data-stage={deal?.stage} aria-labelledby="details-title"
    onPointerDown={event => { pressedBackdrop.current = isDrawerBackdrop(event) }}
    onClick={event => {
      if (pressedBackdrop.current && isDrawerBackdrop(event)) event.currentTarget.close()
      pressedBackdrop.current = false
    }} onClose={() => {
    pressedBackdrop.current = false
    body.current?.scrollTo({ top: 0 })
    onDismiss()
  }}>
    <header className="drawer-header">
      <div className="drawer-header-controls">
        <span className="badge drawer-stage" data-tone={deal?.stage === 'Won' ? 'success' : deal?.stage === 'Lost' ? 'danger' : 'info'} aria-live="polite">{deal?.stage}</span>
        <form method="dialog"><button type="submit" aria-label="Close deal details" className="drawer-close grid place-items-center" autoFocus><Icon name="deal-panel-close" size={20} /></button></form>
      </div>
      <h2 id="details-title">{deal?.company}</h2>
      <p className="text-muted">{deal?.opportunity}</p>
    </header>
    <div ref={body} className="drawer-body">
      <dl className="drawer-facts drawer-fields grid grid-cols-2">
        {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? 'Unavailable'}</dd></div>)}
      </dl>
        <section className="drawer-next-section">
          <h3>Next step</h3>
          <div className="drawer-next">
            <div className="drawer-next-stage"><Icon name="deal-panel-stage" size={20} /><strong>Current Stage: {deal?.stage}</strong></div>
            <p>{deal?.task ? [deal.task, nextStepDetails].filter(Boolean).join(' · ') : 'No next step added.'}</p>
          </div>
        </section>
        <section className="drawer-activity-section">
          <h3>Activity</h3>
          {deal?.task || activity.length ? <ul className="drawer-activity">
            {deal?.task && <DrawerActivityItem title={`Next: ${deal.task}`} detail={dueLabel} current />}
            {activity.map((entry, index) => <DrawerActivityItem key={`${entry.title}-${index}`} {...entry} />)}
          </ul> : <p className="text-muted">No activity recorded yet.</p>}
        </section>
    </div>
    <footer className="drawer-actions">
      {deal && nextStage && <PrimaryButton onClick={() => {
        onMove(deal, nextStage)
        if (nextStage === 'Won') detailsButton.current?.focus()
      }}>Move to {nextStage}</PrimaryButton>}
      <button ref={detailsButton} type="button" className="drawer-secondary" onClick={() => deal && onOpenFullDetails(deal)}>Deal details</button>
      {deal?.stage === 'Qualified' && <PrimaryButton onClick={() => onCreateProposal(deal)}>Create Proposal</PrimaryButton>}
    </footer>
  </dialog>
}
