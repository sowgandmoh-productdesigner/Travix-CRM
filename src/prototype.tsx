import { useState, type Ref, type CSSProperties } from 'react'
import { DealTable, Disclosure, Icon, MetricCards, type Column } from './components'
import type { Deal } from './data'
import { owners, stages } from './prototype-data'

const dollars = (value?: string) => Number(value?.replace(/[^\d]/g, '')) || 0
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const dealScopes = ['All deals', 'My deals', 'High priority']
const pipelineViews = [['Board', 'pipeline-board'], ['List', '23faa']] as const

function PipelineDealCard({ deal, onDetails }: { deal: Deal; onDetails: (deal: Deal) => void }) {
  return <button type="button" className="surface pipeline-deal" onClick={() => onDetails(deal)} aria-label={`View details for ${deal.company}`}>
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

export function SalesPipeline({ allDeals, matches, onDetails, onCreate }: {
  allDeals: Deal[]
  matches: (deal: Deal) => boolean
  onDetails: (deal: Deal) => void
  onCreate: (stage?: string) => void
}) {
  const [view, setView] = useState('Board')
  const [scope, setScope] = useState('All deals')
  const [travelType, setTravelType] = useState('All')
  const [sort, setSort] = useState('Deal value')
  const travelTypes = [...new Set(allDeals.flatMap(deal => deal.travelType ? [deal.travelType] : []))].sort()
  const rows = allDeals.filter(deal =>
    matches(deal) &&
    (scope !== 'My deals' || deal.owner === 'PK') &&
    (scope !== 'High priority' || deal.priority === 'High') &&
    (travelType === 'All' || deal.travelType === travelType)
  ).sort((first, second) => sort === 'Company' ? first.company.localeCompare(second.company) : dollars(second.value) - dollars(first.value))
  const stageGroups = stages.map(stage => ({ ...stage, deals: rows.filter(deal => deal.stage === stage.name) }))
  const pipelineMetrics = [
    { value: allDeals.length, note: 'Total Opportunities', icon: '7f05c', tone: 'blue' },
    { value: currency.format(allDeals.reduce((sum, deal) => sum + dollars(deal.value), 0)), note: 'Total Pipeline Value', icon: '1aeac', tone: 'yellow' },
    { value: '28 days', note: 'Avg Sales Cycle', icon: '95a2c', tone: 'purple' },
    { value: '32%', note: 'Win rate', icon: '3e55e', tone: 'green' },
  ]
  const columns: Column[] = [
    { label: 'Company', width: 25, cell: deal => deal.company },
    { label: 'Opportunity', width: 30, cell: deal => deal.opportunity },
    { label: 'Stage', width: 15, cell: deal => deal.stage },
    { label: 'Deal value', width: 12, cell: deal => deal.value ?? 'Unavailable' },
    { label: 'Action', width: 18, cell: deal => <button type="button" className="details-link" onClick={() => onDetails(deal)}>View Details</button> },
  ]

  return <>
    <MetricCards items={pipelineMetrics} />
    <section className="surface pipeline-overview" aria-labelledby="pipeline-overview-title">
      <h2 id="pipeline-overview-title">Deal Overview</h2>
      <div className="pipeline-stage-bar" aria-hidden="true">
        {stageGroups.filter(stage => stage.deals.length > 0).map(({ name, color, deals }) =>
          <span key={name} style={{ backgroundColor: color, flexGrow: deals.length }} />,
        )}
      </div>
      <div className="pipeline-overview-meta">
        <ul className="pipeline-stage-legend">
          {stageGroups.map(({ name, icon, deals }) =>
            <li className="flex items-center gap-2" key={name}><Icon name={icon} size={10} />{name}<strong>{deals.length}</strong></li>,
          )}
        </ul>
        <p>{rows.length} total {rows.length === 1 ? 'request' : 'requests'} · share of deals by stage</p>
      </div>
    </section>
    <div className="pipeline-controls flex flex-wrap items-center gap-3" aria-label="Pipeline filters">
      <div className="pipeline-segment flex" role="group" aria-label="Pipeline view">
        {pipelineViews.map(([label, icon]) => <button key={label} type="button" aria-pressed={view === label} onClick={() => setView(label)}><Icon name={icon} size={20} />{label}</button>)}
      </div>
      <div className="pipeline-selects flex flex-wrap gap-3">
        <div className="pipeline-select pipeline-travel-type">
          <select aria-label="Travel type" value={travelType} onChange={event => setTravelType(event.target.value)}>
            {['All', ...travelTypes].map(type => <option key={type} value={type}>Travel type: {type}</option>)}
          </select>
          <Icon name="pipeline-angle-down" size={28} />
        </div>
        <div className="pipeline-select pipeline-sort" data-filtered={scope !== 'All deals'}>
          <Disclosure className="pipeline-scope" label={scope === 'All deals' ? 'Filter deals' : `Filter deals, ${scope} selected`} summary={<Icon name="pipeline-filter" size={28} />}>
            <div className="pipeline-scope-menu surface" role="group" aria-label="Deal scope">
              {dealScopes.map(label => <button key={label} type="button" aria-pressed={scope === label} onClick={event => {
                setScope(label)
                const details = event.currentTarget.closest('details')
                if (details) {
                  details.open = false
                  details.querySelector('summary')?.focus()
                }
              }}>{label}</button>)}
            </div>
          </Disclosure>
          <select aria-label="Sort deals" value={sort} onChange={event => setSort(event.target.value)}>
            <option value="Deal value">Sort: Deal value</option><option value="Company">Sort: Company</option>
          </select>
          <Icon name="pipeline-angle-down" size={28} />
        </div>
      </div>
    </div>
    {view === 'List' ? <div className="surface p-4"><DealTable label="Pipeline deals" columns={columns} rows={rows} minWidth={650} /></div> : <>
      {rows.length === 0 && <p role="status" className="text-muted">No matching opportunities.</p>}
      <div className="pipeline-board-scroll" tabIndex={0} role="region" aria-label="Sale Pipeline board">
        <div className="pipeline-board">
          {stageGroups.map(({ name, icon, probability, color, deals }) =>
            <section key={name} className="pipeline-stage" style={{ '--stage-color': color } as CSSProperties} aria-label={name}>
              <header>
                <div className="flex items-center gap-2">
                  <Icon name={icon} size={10} /><h2>{name}</h2><span>{deals.length}</span>
                  <button className="stage-add ml-auto grid place-items-center" type="button" aria-label={`New opportunity in ${name}`} onClick={() => onCreate(name)}><Icon name="pipeline-add" size={20} /></button>
                </div>
                <div className="flex flex-wrap justify-between gap-1"><strong>{currency.format(deals.reduce((sum, deal) => sum + dollars(deal.value), 0))}</strong><span>{probability}% win prob.</span></div>
              </header>
              {deals.map(deal => <PipelineDealCard key={deal.id} deal={deal} onDetails={onDetails} />)}
            </section>,
          )}
        </div>
      </div>
    </>}
  </>
}

export function DealPanel({ dialog, deal }: { dialog: Ref<HTMLDialogElement>; deal?: Deal }) {
  const fields = [
    ['Deal value', deal?.value], ['Weighted value', deal?.id === 'pipeline-0' ? '$1,400' : undefined],
    ['Travelers', deal?.travellers === undefined ? undefined : `${deal.travellers} people`], ['Travel type', deal?.travelType],
    ['Destination', deal?.destination], ['Travel dates', deal?.travel],
    ['Primary contact', deal?.id === 'pipeline-0' ? 'Laura Chen' : undefined], ['Account owner', deal?.owner ? owners[deal.owner] ?? deal.owner : undefined],
  ]

  return <dialog ref={dialog} className="deal-drawer" aria-labelledby="details-title">
    <header className="drawer-section relative">
      <div className="flex items-center justify-between gap-4">
        <span className="drawer-stage flex items-center gap-2"><Icon name="e5d09" size={24} />{deal?.stage}</span>
        <form method="dialog"><button type="submit" aria-label="Close deal details" className="drawer-close grid place-items-center"><Icon name="24f20" size={32} /></button></form>
      </div>
      <h2 id="details-title">{deal?.company}</h2>
      <p className="text-muted">{deal?.opportunity}</p>
    </header>
    <dl className="drawer-section drawer-fields grid grid-cols-2 gap-4">
      {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || 'Unavailable'}</dd></div>)}
    </dl>
    <section className="drawer-section">
      <h3>Next step</h3>
      {deal?.task ? <div className="drawer-next flex items-center gap-3"><span className="drawer-calendar"><Icon name="ce2eb" size={32} /></span><div><strong>{deal.task}</strong><div className="text-muted">{deal.timing ?? deal.date}</div></div></div> : <p className="text-muted">No next step in this sample.</p>}
    </section>
    <section className="drawer-section">
      <h3>Activity</h3>
      {deal?.id === 'pipeline-0' ? <div className="flex items-start gap-3"><Icon name="bebfc" size={12} /><div>Send intake form<div className="text-muted">Due Nov 13</div></div></div> : <p className="text-muted">No activity recorded in this demo.</p>}
    </section>
  </dialog>
}
