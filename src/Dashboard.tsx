import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Badge, DealTable, Header, MetricCards, Panel, PipelineChart, PrimaryButton, Sidebar, type Column } from './components'
import { deals, type DashboardDeal, type Deal } from './data'
import { DealPanel, SalesPipeline, type PipelinePreferences } from './prototype'
import { boardDeals, stageNextSteps, type PipelineStage } from './prototype-data'
import { DealDetailsOverview } from './DealDetailsOverview'
import { CreateProposal, type ProposalDraft } from './CreateProposal'

type DealProgress = Pick<Deal, 'stage' | 'stageTrail' | 'activity' | 'task' | 'timing' | 'nextStepDue'>

export function Dashboard() {
  const [pipelineSidebarOverride, setPipelineSidebarOverride] = useState<boolean>()
  const [pipelinePreferences, setPipelinePreferences] = useState<PipelinePreferences>({ view: 'Board', scope: 'All deals', travelType: 'All', sort: 'Deal value' })
  const [dashboardSidebarOverride, setDashboardSidebarOverride] = useState<boolean>()
  const [compactDashboard, setCompactDashboard] = useState(() => window.matchMedia('(max-width: 1100px)').matches)
  const [query, setQuery] = useState('')
  const [added, setAdded] = useState<DashboardDeal[]>([])
  const [proposalDrafts, setProposalDrafts] = useState<Record<string, Partial<ProposalDraft>>>({})
  const [selectedDeal, setSelectedDeal] = useState<Deal>()
  const [progressByDeal, setProgressByDeal] = useState<Record<string, DealProgress>>({})
  const [destination, setDestination] = useState(() => window.location.hash.slice(1) || 'dashboard')
  const [unavailable, setUnavailable] = useState('')
  const [createStage, setCreateStage] = useState('New Inquiry')
  const [formError, setFormError] = useState('')
  const details = useRef<HTMLDialogElement>(null)
  const boardMove = useRef<{ selector: string; before: DOMRect } | null>(null)
  const detailTrigger = useRef<HTMLElement>(null)
  const pipelineBoardPosition = useRef(0)
  const pipelinePagePosition = useRef(0)
  const detailOrigin = useRef<{ destination: string; top: number } | null>(null)
  const previousDestination = useRef(destination)
  const create = useRef<HTMLDialogElement>(null)
  const placeholder = useRef<HTMLDialogElement>(null)
  const isPipeline = destination === 'sales-pipeline'
  const isDealDetails = destination.startsWith('deal-details/')
  const isCreateProposal = destination.startsWith('create-proposal/')
  const usesPipelineSidebar = isPipeline || isDealDetails || isCreateProposal
  const sidebarCollapsed = (usesPipelineSidebar ? pipelineSidebarOverride : dashboardSidebarOverride) ?? compactDashboard

  useEffect(() => {
    const viewport = window.matchMedia('(max-width: 1100px)')
    function updateSidebar(event: MediaQueryListEvent) {
      setCompactDashboard(event.matches)
      setDashboardSidebarOverride(undefined)
      setPipelineSidebarOverride(undefined)
    }
    viewport.addEventListener('change', updateSidebar)
    return () => viewport.removeEventListener('change', updateSidebar)
  }, [])

  function toggleSidebar() {
    if (usesPipelineSidebar) setPipelineSidebarOverride(!sidebarCollapsed)
    else setDashboardSidebarOverride(!sidebarCollapsed)
  }

  useEffect(() => {
    function syncLocation() {
      setDestination(window.location.hash.slice(1) || 'dashboard')
    }
    window.addEventListener('hashchange', syncLocation)
    return () => window.removeEventListener('hashchange', syncLocation)
  }, [])

  useEffect(() => {
    const fromDetails = /^(deal-details|create-proposal)\//.test(previousDestination.current)
    previousDestination.current = destination
    if (isDealDetails || isCreateProposal) {
      window.scrollTo(0, 0)
      document.querySelector<HTMLElement>(isCreateProposal ? '#create-proposal h1' : '#deal-details h1')?.focus({ preventScroll: true })
      return
    }
    if (fromDetails) {
      const origin = detailOrigin.current
      const top = origin?.destination === destination ? origin.top : isPipeline ? pipelinePagePosition.current : 0
      const frame = window.requestAnimationFrame(() => window.scrollTo(0, top))
      return () => window.cancelAnimationFrame(frame)
    }
    if (window.location.hash) document.getElementById(destination)?.scrollIntoView()
  }, [destination, isDealDetails, isCreateProposal, isPipeline])

  useEffect(() => {
    if (!isPipeline) return
    const rememberPosition = () => { pipelinePagePosition.current = window.scrollY }
    window.addEventListener('scroll', rememberPosition, { passive: true })
    return () => window.removeEventListener('scroll', rememberPosition)
  }, [isPipeline])

  useLayoutEffect(() => {
    const move = boardMove.current
    boardMove.current = null
    const timing = getComputedStyle(document.documentElement)
    const duration = parseFloat(timing.getPropertyValue('--crm-motion-drawer'))
    if (!duration || typeof Element.prototype.animate !== 'function') return

    const options = { duration, easing: timing.getPropertyValue('--crm-motion-ease').trim() }
    details.current?.querySelector('.drawer-next')?.animate([{ opacity: .85 }, { opacity: 1 }], options)

    if (!move) return
    const card = document.querySelector(move.selector)
    const board = card?.closest('.pipeline-board-scroll')?.getBoundingClientRect()
    if (!card || !board) return
    const after = card.getBoundingClientRect()
    if ([move.before, after].some(rect => rect.right <= board.left || rect.left >= board.right)) return
    const x = move.before.left - after.left
    const y = move.before.top - after.top
    if (x || y) card.animate([{ translate: `${x}px ${y}px` }, { translate: '0 0' }], options)
  }, [progressByDeal])

  const matches = (deal: Deal) => [deal.company, deal.opportunity].some(value => value.toLowerCase().includes(query.trim().toLowerCase()))
  const rows = [...deals, ...added].filter(matches)
  const taskRows = deals.filter(matches)
  const company = (deal: Deal) => deal.company
  const date = (deal: Deal) => deal.date ?? 'Unavailable'
  function withProgress(deal: Deal): Deal {
    return { ...deal, ...progressByDeal[deal.id] }
  }

  function openDetails(deal: Deal) {
    detailTrigger.current = isPipeline && document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSelectedDeal(deal)
    details.current?.showModal()
  }

  function openFullDetails(deal: Deal) {
    detailOrigin.current = { destination, top: window.scrollY }
    if (isPipeline) pipelinePagePosition.current = window.scrollY
    detailTrigger.current = null
    details.current?.close()
    const page = `deal-details/${encodeURIComponent(deal.id)}`
    window.history.pushState({ dealDetailsOrigin: destination }, '', `#${page}`)
    setDestination(page)
  }

  function backToPipeline(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || window.history.state?.dealDetailsOrigin !== 'sales-pipeline') return
    event.preventDefault()
    window.history.back()
  }

  function restoreDetailFocus() {
    const trigger = detailTrigger.current
    detailTrigger.current = null
    if (!isPipeline || !trigger) return
    const destination = trigger.isConnected ? trigger : document.querySelector<HTMLElement>('#sales-pipeline [tabindex="0"]')
    destination?.focus({ preventScroll: true })
  }

  function moveDeal(deal: Deal, stage: PipelineStage) {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const selector = `#sales-pipeline .pipeline-deal[data-deal-id="${CSS.escape(deal.id)}"]`
      const card = document.querySelector(selector)
      if (card) boardMove.current = { selector, before: card.getBoundingClientRect() }
    }
    setProgressByDeal(previous => {
      const current = previous[deal.id]
      if ((current?.stage ?? deal.stage) !== deal.stage) return previous
      return {
        ...previous,
        [deal.id]: {
          stage,
          stageTrail: [...(current?.stageTrail ?? deal.stageTrail ?? []), deal.stage],
          task: stageNextSteps[stage],
          timing: undefined,
          nextStepDue: null,
          activity: [{ title: `Moved to ${stage}`, detail: 'Just now' }, ...(current?.activity ?? deal.activity ?? [])],
        },
      }
    })
  }

  function openCreate(stage = 'New Inquiry') {
    setCreateStage(stage)
    setFormError('')
    create.current?.querySelector('form')?.reset()
    create.current?.showModal()
  }

  function openUnavailable(label: string) {
    setUnavailable(label)
    placeholder.current?.showModal()
  }

  const action = (deal: Deal, label: string) => <button className="details-link" onClick={() => openDetails(boardDeals.find(item => item.id === deal.id) ?? deal)}>{label}</button>
  const attention: Column<DashboardDeal>[] = [
    { label: 'Company', width: 23, cell: company },
    { label: 'Request/ Proposal Name', width: 22.3, cell: deal => deal.opportunity },
    { label: 'Type', width: 15.4, cell: deal => <Badge label={deal.requestType} /> },
    { label: 'Submitted date', width: 15, cell: date },
    { label: 'Status', width: 12.3, cell: deal => <Badge label={deal.reviewStatus} /> },
    { label: 'Action', width: 12, cell: deal => action(deal, 'Review') },
  ]
  const followUps: Column<DashboardDeal>[] = [
    { label: 'Company', width: 27, cell: company },
    { label: 'Destination', width: 22, cell: deal => deal.destination },
    { label: 'Travel dates', width: 29, cell: deal => deal.travel },
    { label: 'Status', width: 22, cell: deal => <Badge label={deal.followUpStatus} /> },
  ]
  const taskOverview: Column<DashboardDeal>[] = [
    { label: 'Task Name', width: 25, cell: deal => deal.task },
    { label: 'Company', width: 23, cell: company },
    { label: 'Due date', width: 20, cell: date },
    { label: 'Priority', width: 14, cell: deal => <Badge label={deal.taskPriority} /> },
    { label: 'Status', width: 18, cell: deal => <Badge label={deal.reviewStatus} /> },
  ]
  const dealOverview: Column<DashboardDeal>[] = [
    { label: 'Company', width: 21, cell: company },
    { label: 'Opportunity', width: 20.4, cell: deal => deal.opportunity },
    { label: 'Deal value', width: 9.9, cell: deal => deal.value },
    { label: 'Travellers', width: 10.1, cell: deal => deal.travellers },
    { label: 'Priority', width: 10.6, cell: deal => <Badge label={deal.priority} /> },
    { label: 'Due date', width: 14, cell: date },
    { label: 'Action', width: 14, cell: deal => action(deal, 'View deal') },
  ]

  function addOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const company = String(fields.get('company') ?? '').trim()
    const opportunity = String(fields.get('opportunity') ?? '').trim()
    if (!company || !opportunity) {
      setFormError('Enter both a company and an opportunity name.')
      form.querySelector<HTMLInputElement>(!company ? '[name="company"]' : '[name="opportunity"]')?.focus()
      return
    }
    setAdded(previous => [...previous, { id: `demo-${previous.length + 1}`, stage: createStage, company, opportunity, date: new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date()) }])
    setQuery('')
    form.reset()
    create.current?.close()
  }

  const detailId = isDealDetails || isCreateProposal ? destination.slice(destination.indexOf('/') + 1) : undefined
  const detailDeal = detailId && [...boardDeals, ...added, ...deals].find(deal => encodeURIComponent(deal.id) === detailId)

  return <div className="shell" data-collapsed={sidebarCollapsed} data-view={usesPipelineSidebar ? 'pipeline' : 'dashboard'}>
    <Sidebar collapsed={sidebarCollapsed} toggle={toggleSidebar} current={isDealDetails || isCreateProposal ? 'sales-pipeline' : destination} onUnavailable={openUnavailable} isPipeline={usesPipelineSidebar} />
    {isCreateProposal ? <CreateProposal key={detailId} deal={detailDeal ? withProgress(detailDeal) : undefined}
      draft={detailId ? proposalDrafts[detailId] : undefined}
      onDraftChange={changes => {
        if (detailId) setProposalDrafts(previous => ({ ...previous, [detailId]: { ...previous[detailId], ...changes } }))
      }}
      query={query} onSearch={setQuery} onCreate={() => openCreate()} /> : isDealDetails ? <DealDetailsOverview deal={detailDeal ? withProgress(detailDeal) : undefined} onBack={backToPipeline}
      query={query} onSearch={setQuery} onCreate={() => openCreate()} /> : <main id={isPipeline ? 'sales-pipeline' : 'dashboard'} className="dashboard flex min-w-0 flex-col">
      <Header query={query} onSearch={setQuery} onCreate={() => openCreate()} isPipeline={isPipeline} />
      {isPipeline ? <SalesPipeline allDeals={[...boardDeals, ...added].map(withProgress)} matches={matches} onDetails={openDetails} onCreate={openCreate}
        preferences={pipelinePreferences} onPreferencesChange={setPipelinePreferences} boardPosition={pipelineBoardPosition} /> : <>
        <MetricCards created={added.length} />
        <Panel id="attention" title="Opportunities Requiring Attention" icon="dashboard-attention">
          <DealTable label="Opportunities requiring attention" columns={attention} rows={rows} minWidth={825} />
        </Panel>
        <div className="middle-row grid">
          <Panel id="tasks" title="Today’s Tasks & Upcoming Follow-ups" icon="dashboard-tasks">
            <DealTable label="Upcoming follow-ups" columns={followUps} rows={taskRows} minWidth={416} />
          </Panel>
          <Panel id="task-overview" title="Deal Overview" icon="dashboard-calendar">
            <DealTable label="Tasks by deal" columns={taskOverview} rows={taskRows} minWidth={560} />
          </Panel>
        </div>
        <div className="bottom-row grid">
          <Panel id="deals" title="Deal Overview" icon="dashboard-attention" destination="#sales-pipeline">
            <DealTable label="Deal overview" columns={dealOverview} rows={rows} minWidth={790} />
          </Panel>
          <Panel id="pipeline" title="Travel pipeline" icon="59324" destination="#sales-pipeline"><PipelineChart /></Panel>
        </div>
      </>}
    </main>}
    <DealPanel dialog={details} deal={selectedDeal && withProgress(selectedDeal)} onMove={moveDeal} onDismiss={restoreDetailFocus} onOpenFullDetails={openFullDetails} />
    <dialog ref={placeholder} className="surface modal" aria-labelledby="unavailable-title">
      <h2 id="unavailable-title">{unavailable}</h2>
      <p className="mb-4">This screen isn’t part of this prototype.</p>
      <form method="dialog"><PrimaryButton type="submit">Back</PrimaryButton></form>
    </dialog>
    <dialog ref={create} className="surface modal" aria-labelledby="create-title" aria-describedby="create-description">
      <h2 id="create-title">New Opportunity</h2>
      <p id="create-description" className="mb-4 text-muted">Demo only. New opportunities reset when you reload.</p>
      <form className="grid gap-4" onSubmit={addOpportunity}>
        <label>Company<input name="company" required /></label>
        <label>Opportunity<input name="opportunity" required /></label>
        {formError && <p role="alert">{formError}</p>}
        <div className="flex justify-end gap-3"><button type="button" onClick={() => create.current?.close()}>Cancel</button><PrimaryButton type="submit">Add Opportunity</PrimaryButton></div>
      </form>
    </dialog>
  </div>
}
