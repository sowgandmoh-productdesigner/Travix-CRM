import { useState, type Ref, type CSSProperties } from 'react'
import { DealTable, Icon, type Column } from './components'
import type { Deal } from './data'
import { owners, stages } from './prototype-data'

const dollars = (value?: string) => Number(value?.replace(/[^\d]/g, '')) || 0
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const pipelineMetrics = ['Total Opportunities', 'Total Pipeline Value', 'Avg Sales Cycle', 'Win rate']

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
  const values = [allDeals.length, currency.format(allDeals.reduce((sum, deal) => sum + dollars(deal.value), 0)), '28 days', '32%']
  const columns: Column[] = [
    { label: 'Company', width: 25, cell: deal => deal.company },
    { label: 'Opportunity', width: 30, cell: deal => deal.opportunity },
    { label: 'Stage', width: 15, cell: deal => deal.stage },
    { label: 'Deal value', width: 12, cell: deal => deal.value ?? 'Unavailable' },
    { label: 'Action', width: 18, cell: deal => <button type="button" className="details-link" onClick={() => onDetails(deal)}>View Details</button> },
  ]

  return <>
    <div className="metrics grid gap-4">
      {pipelineMetrics.map((label, index) => <article className="metric surface flex items-center" key={label}>
        <span className="metric-icon grid shrink-0 place-items-center"><Icon name="7f05c" size={26} /></span>
        <div className="min-w-0"><strong>{values[index]}</strong><span className="text-muted">{label}</span></div>
      </article>)}
    </div>
    <div className="pipeline-controls flex flex-wrap items-center gap-3" aria-label="Pipeline filters">
      <div className="pipeline-segment flex" aria-label="Pipeline view">
        {['Board', 'List'].map(label => <button key={label} type="button" aria-pressed={view === label} onClick={() => setView(label)}>{label}</button>)}
      </div>
      <div className="flex flex-wrap gap-2" aria-label="Filter deals">
        {['All deals', 'My deals', 'High priority'].map(label => <button key={label} className="pipeline-filter" type="button" aria-pressed={scope === label} onClick={() => setScope(label)}>{label}</button>)}
      </div>
      <div className="pipeline-selects flex flex-wrap gap-2">
        <select aria-label="Travel type" value={travelType} onChange={event => setTravelType(event.target.value)}>
          {['All', ...travelTypes].map(type => <option key={type} value={type}>Travel type: {type}</option>)}
        </select>
        <select aria-label="Sort deals" value={sort} onChange={event => setSort(event.target.value)}>
          <option>Deal value</option><option>Company</option>
        </select>
      </div>
    </div>
    {view === 'List' ? <div className="surface p-4"><DealTable label="Pipeline deals" columns={columns} rows={rows} minWidth={650} /></div> : <>
      {rows.length === 0 && <p role="status" className="text-muted">No matching opportunities.</p>}
      <div className="pipeline-board-scroll" tabIndex={0} role="region" aria-label="Sale Pipeline board">
        <div className="pipeline-board">
          {stages.map(({ name, probability, color }) => {
            const stageDeals = rows.filter(deal => deal.stage === name)
            return <section key={name} className="pipeline-stage" style={{ '--stage-color': color } as CSSProperties} aria-label={name}>
              <header>
                <div className="flex items-center gap-2"><span className="stage-dot" /><h2 className="font-bold">{name}</h2><span>{stageDeals.length}</span><button className="stage-add ml-auto" type="button" aria-label={`New opportunity in ${name}`} onClick={() => onCreate(name)}>+</button></div>
                <div className="flex flex-wrap justify-between gap-1"><strong>{currency.format(stageDeals.reduce((sum, deal) => sum + dollars(deal.value), 0))}</strong><span>{probability}% win prob.</span></div>
              </header>
              {stageDeals.map(deal => <button type="button" className="surface pipeline-deal" key={deal.id} onClick={() => onDetails(deal)} aria-label={`View details for ${deal.company}`}>
                <span className="flex flex-wrap justify-between gap-1">{deal.travelType && <span className="pipeline-tag">{deal.travelType}</span>}{deal.priority && <span className="pipeline-priority" data-priority={deal.priority}>{deal.priority}</span>}</span>
                <strong>{deal.company}</strong><span className="pipeline-subtext">{deal.opportunity}</span>
                <span className="flex justify-between gap-1"><strong className="pipeline-value">{deal.value ?? 'Unavailable'}</strong>{deal.travellers !== undefined && <span>{deal.travellers} travellers</span>}</span>
                {deal.destination && <span className="pipeline-subtext">{deal.destination} · {deal.travel}</span>}
                {deal.task && <span className="pipeline-next flex items-center gap-2"><span className="owner-avatar">{deal.owner}</span><span>{deal.task}<small className="block pipeline-subtext">{deal.timing}</small></span></span>}
              </button>)}
            </section>
          })}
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
