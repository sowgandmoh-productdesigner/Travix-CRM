import { studyEvent } from './study'
import { useEffect, useRef, useState, type MouseEventHandler, type ReactNode } from 'react'
import { CrmFeedback, Header, Icon } from './components'
import { EditDealDrawer, type DealEditSection } from './EditDealDrawer'
import type { Deal, DealTask } from './data'
import { formatCrmDate, getDealDueDate, owners, stages } from './prototype-data'

const tabs = ['Overview', 'Travel Requirements', 'Communication', 'Proposals', 'Activities', 'Documents']
const unavailable = 'Unavailable'
const taskTones: Record<DealTask['status'], string> = { Completed: 'success', 'In Progress': 'warning', 'To Do': 'info' }

function TravelNotes({ title, items, empty }: { title: string; items?: readonly string[]; empty: string }) {
  return <div>
    <h3>{title}</h3>
    {items?.length ? <ul role="list">{items.map((item, index) => <li key={index}>{item}</li>)}</ul> : <p>{empty}</p>}
  </div>
}

function OverviewIcon({ name, size = 24 }: { name: string; size?: number }) {
  if (name === 'overview') return <Icon name="dashboard-frame-warning" size={20} />
  return <Icon name={`deal-overview-${name}`} size={size} />
}

function EditIcon({ label, icon, onClick }: { label: string; icon: string; onClick?: MouseEventHandler<HTMLButtonElement> }) {
  return <button type="button" className="deal-overview-icon-button" aria-label={label} aria-disabled={!onClick || undefined} onClick={onClick}><OverviewIcon name={icon} /></button>
}

function OverviewCard({ id, title, icon, action, children }: {
  id: string; title: string; icon: string; action?: ReactNode; children: ReactNode
}) {
  return <section className="surface deal-overview-card" aria-labelledby={id}>
    <header><OverviewIcon name={icon} /><h2 id={id}>{title}</h2>{action}</header>
    {children}
  </section>
}

function OverviewContent({ deal, sent, openEdit }: { deal: Deal; sent: boolean; openEdit: (section: DealEditSection, trigger: HTMLButtonElement) => void }) {
  const owner = deal.owner && (owners[deal.owner] ?? deal.owner)
  const due = getDealDueDate(deal)
  const summary = [['Deal Value', deal.value], ['Travelers', deal.travellers], ['Travel Dates', deal.travel], ['Destination', deal.destination]]
  const facts = [
    ['Opportunity Name', deal.opportunity], ['Account', deal.company], ['Deal Owner', owner],
    ['Priority', deal.priority ? <span className="badge" data-tone={deal.priority === 'High' ? 'danger' : deal.priority === 'Medium' ? 'warning' : 'success'}>{deal.priority}</span> : undefined],
    ['Expected Close Date', deal.expectedCloseDate && formatCrmDate(deal.expectedCloseDate)], ['Description', deal.description],
  ] as const
  const departure = Date.parse(deal.departureDate ?? '')
  const arrival = Date.parse(deal.returnDate ?? '')
  const compactTravel = Number.isFinite(departure) && Number.isFinite(arrival) && arrival >= departure
    ? new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).formatRange(departure, arrival)
    : deal.travel
  const travel = [
    ['Destination', deal.destination, 'destination'], ['Travel Dates', compactTravel, 'dates'],
    ['Travelers', deal.travellers === undefined ? undefined : `${deal.travellers} People`, 'travellers'], ['Travel Type', deal.travelType, 'package'],
  ] as const
  const visited = new Set(deal.stageTrail)
  for (const { name } of stages) {
    if (deal.activity?.some(entry => entry.title === `Moved to ${name}`)) visited.add(name)
  }
  const currentIndex = stages.findIndex(({ name }) => name === deal.stage)
  const firstVisit = stages.findIndex(({ name }) => visited.has(name))
  let checklist = deal.checklist?.map((task, index) => {
    const completed = deal.id === 'northstar-retreat' && (sent ? index < 4 : currentIndex >= 1 && index < 2)
    return completed ? { ...task, status: 'Completed' as const } : task
  }) ?? (deal.task ? [{ title: deal.task, status: 'To Do' as const }] : [])
  if (deal.checklist && (deal.stage === 'Negotiation' || deal.stage === 'Won')) {
    checklist = checklist.filter(task => task.status === 'Completed' && task.title !== deal.task)
    if (deal.task) checklist.push({ title: deal.task, status: 'To Do' })
  }

  return <>
    <section className="surface deal-overview-summary" aria-label="Deal summary">
      <div className="deal-overview-identity">
        <span className="deal-overview-account"><OverviewIcon name="account" size={32} /></span>
        <div><h2>{deal.company}</h2><p>{deal.opportunity}</p><small>Corporate Account</small></div>
      </div>
      <dl>{summary.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? unavailable}</dd></div>)}</dl>
      <div className="deal-overview-summary-actions">
        <span className="badge" data-tone={deal.stage === 'Won' || deal.stage === 'Proposal' ? 'success' : deal.stage === 'Lost' ? 'danger' : 'info'}>{deal.stage}</span>
        <EditIcon label="Edit deal" icon="edit-summary" onClick={event => openEdit('overview', event.currentTarget)} />
      </div>
    </section>
    <div className="deal-overview-tabs" role="tablist" aria-label="Deal sections">
      {tabs.map((tab, index) => <button key={tab} type="button" role="tab" id={index === 0 ? 'deal-overview-tab' : undefined}
        aria-selected={index === 0} aria-controls={index === 0 ? 'deal-overview-content' : undefined}
        aria-disabled={index > 0 || undefined}>{tab}</button>)}
    </div>
    <div id="deal-overview-content" className="deal-overview-columns" role="tabpanel" aria-labelledby="deal-overview-tab">
      <div className="deal-overview-column">
        <OverviewCard id="deal-overview-facts" title="Deal Overview" icon="overview" action={<EditIcon label="Edit deal overview" icon="edit" onClick={event => openEdit('overview', event.currentTarget)} />}>
          <dl className="deal-overview-facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? unavailable}</dd></div>)}</dl>
        </OverviewCard>
        <OverviewCard id="deal-overview-travel" title="Travel Details" icon="travel" action={<EditIcon label="Edit travel details" icon="edit" onClick={event => openEdit('travel', event.currentTarget)} />}>
          <dl className="deal-overview-travel">{travel.map(([label, value, icon]) => <div key={label}>
            <dt><OverviewIcon name={icon} size={20} />{label}</dt><dd>{value ?? unavailable}</dd>
          </div>)}</dl>
          <div className="deal-overview-travel-more">
            <TravelNotes title="Trip Details" items={deal.tripDetails} empty="No trip details available." />
            <TravelNotes title="Additional Requests" items={deal.additionalRequests} empty="No additional requests available." />
          </div>
        </OverviewCard>
      </div>
      <div className="deal-overview-column">
        <OverviewCard id="deal-overview-stage" title="Deal stage" icon="stages">
          <ol className="deal-overview-stages" aria-label="Sales stages" dir="ltr">{stages.map(({ name }, index) => {
            const current = index === currentIndex
            const complete = (index < currentIndex && visited.has(name)) || (current && name === 'Won')
            const skipped = firstVisit >= 0 && index > firstVisit && index < currentIndex && !complete
            const status = complete ? 'Completed' : current ? 'Current' : skipped ? 'Skipped' : index < currentIndex ? 'No recorded visit' : 'Pending'
            const connectsNext = index < stages.length - 1
            return <li key={name} aria-current={current ? 'step' : undefined} data-complete={complete}
              data-connects-next={connectsNext} data-stage-status={status} title={status}>
              <OverviewIcon name={complete ? 'stage-complete' : current ? 'stage-current' : 'stage-pending'} size={24} />
              <span>{name}<span className="sr-only"> ({status})</span></span>
            </li>
          })}</ol>
          <div className="deal-overview-stage-callout">
            <strong><OverviewIcon name="stage-callout" size={20} />Current Stage: {deal.stage}</strong>
            <p>{deal.stageNotes?.[deal.stage] ?? deal.task ?? 'No next step added.'}</p>
          </div>
        </OverviewCard>
        <OverviewCard id="deal-overview-next" title="Next Step" icon="next-step" action={due && deal.task ? <span className="badge" data-tone="info">{formatCrmDate(due)}</span> : undefined}>
          <p className="text-muted deal-overview-next-task">{deal.task ?? 'No next step added.'}</p>
        </OverviewCard>
        <OverviewCard id="deal-overview-tasks" title="Task & Activities" icon="tasks" action={<EditIcon label="Edit tasks" icon="edit" />}>
          {checklist.length ? <ul className="deal-overview-activity">
            {checklist.map(({ title, status }) => <li key={title} data-status={status}>
              <input type="checkbox" aria-label={title} checked={status === 'Completed'} disabled />
              <span>{title}</span><span className="badge" data-tone={taskTones[status]}>{status}</span>
            </li>)}
          </ul> : <p className="text-muted">No tasks recorded yet.</p>}
        </OverviewCard>
      </div>
    </div>
  </>
}

export function DealDetailsOverview({ deal, query, onSearch, onCreate, onBack, sent, studyDeal, travelTypes, onSave, onDismissSend }: {
  deal?: Deal; query: string; onSearch: (query: string) => void; onCreate: () => void; onBack: MouseEventHandler<HTMLAnchorElement>
  sent: boolean
  studyDeal?: 'created' | 'example'
  travelTypes: string[]
  onSave: (deal: Deal, changes: Partial<Deal>) => boolean
  onDismissSend?: () => void
}) {
  useEffect(() => {
    if (!deal?.id || !sent) return
    const stage = document.querySelector('[aria-labelledby="deal-overview-stage"]')
    if (!stage || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      studyEvent('deal_status_viewed', studyDeal)
    }, { threshold: 0.5 })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [deal?.id, sent, studyDeal])
  const [edit, setEdit] = useState<{ id: string; section: DealEditSection }>()
  const editTrigger = useRef<HTMLButtonElement>(null)
  function closeEdit() {
    setEdit(undefined)
    requestAnimationFrame(() => editTrigger.current?.focus())
  }
  return <main id="deal-details" className="dashboard deal-overview-page flex min-w-0 flex-col">
    <nav className="deal-overview-breadcrumb" aria-label="Breadcrumb">
      <a href="#sales-pipeline" onClick={onBack}>Sale Pipeline</a>
      {deal && <><OverviewIcon name="breadcrumb" size={16} /><span>{deal.company}</span></>}
      <OverviewIcon name="breadcrumb" size={16} /><span aria-current="page">Deal Details</span>
    </nav>
    <Header title="Deal Details" subtitle="View opportunity information, travel requirements, and next steps."
      query={query} onSearch={onSearch} onCreate={onCreate} isPipeline />
    {deal ? <OverviewContent deal={deal} sent={sent} openEdit={(section, trigger) => {
      editTrigger.current = trigger
      setEdit({ id: deal.id, section })
    }} /> : <p className="surface deal-overview-card">This deal is unavailable.</p>}
    {edit && deal?.id === edit.id && <EditDealDrawer deal={deal} section={edit.section} travelTypes={travelTypes}
      onSave={changes => onSave(deal, changes)} onClose={closeEdit} />}
    {deal && onDismissSend && <CrmFeedback overlay={deal.id === 'northstar-retreat'} tone="success" title="Proposal sent successfully" onDismiss={onDismissSend}>
      The proposal has been sent to {deal.company}.
    </CrmFeedback>}
    <footer className="surface deal-overview-footer">
      <a href="#sales-pipeline" onClick={onBack}><OverviewIcon name="back" />Back to Pipeline</a>
      {deal && <div>
        <button type="button" aria-disabled="true">Log Activity</button>
        {(sent || !['New Inquiry', 'Won', 'Lost'].includes(deal.stage)) && <a className="primary" onClick={() => { if (!sent) studyEvent('create_proposal_clicked', studyDeal) }} href={`#create-proposal/${encodeURIComponent(deal.id)}${sent ? '?view=sent' : ''}`}>{sent ? 'View Proposal' : 'Create Proposal'}<OverviewIcon name="forward" /></a>}
      </div>}
    </footer>
  </main>
}
