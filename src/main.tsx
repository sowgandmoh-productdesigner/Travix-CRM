import { StrictMode, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import { Badge, DealTable, Header, MetricCards, Panel, PipelineChart, Sidebar, type Column } from './components'
import { deals, type Deal } from './data'
import './styles.css'

function Dashboard() {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia('(max-width: 760px)').matches)
  const [query, setQuery] = useState('')
  const [added, setAdded] = useState<Deal[]>([])
  const [selected, setSelected] = useState<Deal>()
  const details = useRef<HTMLDialogElement>(null)
  const create = useRef<HTMLDialogElement>(null)
  const matches = (deal: Deal) => [deal.company, deal.opportunity].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
  const rows = [...deals, ...added].filter(matches)
  const taskRows = deals.filter(matches)
  const badge = () => <Badge />
  const company = (deal: Deal) => deal.company
  const date = (deal: Deal) => deal.date
  const action = (deal: Deal) => <button className="details-link" onClick={() => { setSelected(deal); details.current?.showModal() }}>View Details</button>
  const attention: Column[] = [
    { label: 'Company', width: 20, cell: company }, { label: 'Request/ Proposal Name', width: 20, cell: deal => deal.opportunity },
    { label: 'Priority', width: 14.6, cell: badge }, { label: 'Submitted date', width: 20, cell: date },
    { label: 'Status', width: 14.6, cell: badge }, { label: 'Action', width: 10.8, cell: action },
  ]
  const followUps: Column[] = [
    { label: 'Company', width: 24, cell: company }, { label: 'Destination', width: 21, cell: deal => deal.destination },
    { label: 'Travel dates', width: 28, cell: deal => deal.travel }, { label: 'Status', width: 27, cell: badge },
  ]
  const taskOverview: Column[] = [
    { label: 'Task Name', width: 25, cell: deal => deal.task }, { label: 'Company', width: 25, cell: company },
    { label: 'Due date', width: 20, cell: date }, { label: 'Priority', width: 13, cell: badge }, { label: 'Priority', width: 17, cell: badge },
  ]
  const dealOverview: Column[] = [
    { label: 'Company', width: 19, cell: company }, { label: 'Opportunity', width: 19, cell: deal => deal.opportunity },
    { label: 'Deal value', width: 10.5, cell: deal => deal.value }, { label: 'Travellers', width: 11.5, cell: deal => deal.travellers },
    { label: 'Priority', width: 10, cell: badge }, { label: 'Due date', width: 14.6, cell: date }, { label: 'Action', width: 15.4, cell: action },
  ]

  function addOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const company = String(fields.get('company') ?? '').trim()
    const opportunity = String(fields.get('opportunity') ?? '').trim()
    if (!company || !opportunity) return
    setAdded(previous => [...previous, { company, opportunity, date: new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date()), value: '—', travellers: 0, destination: '', travel: '', task: '' }])
    setQuery('')
    form.reset()
    create.current?.close()
  }

  return <div className="shell" data-collapsed={collapsed}>
    <Sidebar collapsed={collapsed} toggle={() => setCollapsed(value => !value)} />
    <main id="dashboard" className="dashboard flex min-w-0 flex-col gap-6">
      <Header query={query} onSearch={setQuery} onCreate={() => create.current?.showModal()} />
      <MetricCards created={added.length} />
      <Panel id="attention" title="Opportunities Requiring Attention" icon="a3a66">
        <DealTable label="Opportunities requiring attention" columns={attention} rows={rows} minWidth={720} framed={false} />
      </Panel>
      <div className="middle-row grid">
        <Panel id="tasks" title="Today’s Tasks & Upcoming Follow-ups" icon="cdef3">
          <DealTable label="Upcoming follow-ups" columns={followUps} rows={taskRows} minWidth={370} />
        </Panel>
        <Panel id="task-overview" title="Deal Overview" icon="04808">
          <DealTable label="Tasks by deal" columns={taskOverview} rows={taskRows} minWidth={495} />
        </Panel>
      </div>
      <div className="bottom-row grid">
        <Panel id="deals" title="Deal Overview" icon="a3a66">
          <DealTable label="Deal overview" columns={dealOverview} rows={rows} minWidth={700} />
        </Panel>
        <Panel id="pipeline" title="Travel Request Pipeline" icon="59324"><PipelineChart /></Panel>
      </div>
    </main>
    <dialog ref={details} className="surface modal" aria-labelledby="details-title">
      <h2 id="details-title">{selected?.opportunity}</h2>
      {selected && <dl><dt>Company</dt><dd>{selected.company}</dd><dt>Date</dt><dd>{selected.date}</dd><dt>Deal value</dt><dd>{selected.value}</dd><dt>Travellers</dt><dd>{selected.travellers}</dd></dl>}
      <form method="dialog"><button className="primary">Close</button></form>
    </dialog>
    <dialog ref={create} className="surface modal" aria-labelledby="create-title">
      <h2 id="create-title">New Opportunity</h2>
      <form className="grid gap-4" onSubmit={addOpportunity}>
        <label>Company<input name="company" required /></label>
        <label>Opportunity<input name="opportunity" required /></label>
        <div className="flex justify-end gap-3"><button type="button" onClick={() => create.current?.close()}>Cancel</button><button className="primary" type="submit">Add Opportunity</button></div>
      </form>
    </dialog>
  </div>
}

createRoot(document.getElementById('root')!).render(<StrictMode><Dashboard /></StrictMode>)
