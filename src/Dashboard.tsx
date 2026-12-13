import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Badge, CrmFeedback, DealTable, Header, MetricCards, Panel, PipelineChart, PrimaryButton, Sidebar, type Column } from './components'
import { deals, metrics, type DashboardDeal, type Deal } from './data'
import { DealPanel, matchesPipelineScope, matchesPipelineTravelType, proposalPipelinePath, proposalScope, SalesPipeline, type PipelinePreferences } from './prototype'
import { boardDeals, demoAwaitingResponse, formatCrmDate, formatDealTotals, formatDealValue, isOpenDeal, northstarDemo, openPipelineValue, priorDemoDeals, stageNextSteps, type PipelineStage } from './prototype-data'
import { DealDetailsOverview } from './DealDetailsOverview'
import { CreateProposal, defaultDraft } from './CreateProposal'
import { NewOpportunityDrawer } from './NewOpportunityDrawer'
import { calendarDate, emptyRecords, proposalTotal, readRecords, recordSend, saveRecords, type CrmRecords, type ProposalDraft } from './crm-prototype-store'

export function Dashboard() {
  const [pipelineSidebarOverride, setPipelineSidebarOverride] = useState<boolean>()
  const [pipelinePreferences, setPipelinePreferences] = useState<PipelinePreferences>(() => {
    let sort = 'Newest first'
    try {
      const saved = sessionStorage.getItem('travix-pipeline-sort')
      if (saved === 'Deal value' || saved === 'Company') sort = saved
    } catch { /* Sorting still works when session storage is unavailable. */ }
    return { view: 'Board', scope: 'All deals', travelType: 'All', sort }
  })
  const [dashboardSidebarOverride, setDashboardSidebarOverride] = useState<boolean>()
  const [compactDashboard, setCompactDashboard] = useState(() => window.matchMedia('(max-width: 1100px)').matches)
  const [query, setQuery] = useState('')
  const [taskQuery, setTaskQuery] = useState('')
  const [initial] = useState(() => {
    try { return { records: readRecords(localStorage), error: '' } }
    catch { return { records: emptyRecords, error: 'Saved CRM data is unavailable. Existing data has been kept.' } }
  })
  const [records, setRecords] = useState(initial.records)
  const currentRecords = useRef(initial.records)
  const [storageError, setStorageError] = useState(initial.error)
  const [feedback, setFeedback] = useState<{ route: string; title: string }>()
  const [createdDealId, setCreatedDealId] = useState<string>()
  const [pipelineUnavailable, setPipelineUnavailable] = useState(() =>
    import.meta.env.MODE === 'test' && sessionStorage.getItem('travix-test-pipeline-fail') === '1')
  const { added, drafts: proposalDrafts, progress: progressByDeal } = records
  const [selectedDeal, setSelectedDeal] = useState<Deal>()
  const [destination, setDestination] = useState(() => window.location.hash.slice(1) || 'dashboard')
  const [unavailable, setUnavailable] = useState('')
  const details = useRef<HTMLDialogElement>(null)
  const boardMove = useRef<{ selector: string; before: DOMRect } | null>(null)
  const detailTrigger = useRef<HTMLElement>(null)
  const pipelineBoardPosition = useRef(0)
  const pipelinePagePosition = useRef(0)
  const detailOrigin = useRef<{ destination: string; top: number } | null>(null)
  const previousDestination = useRef(destination)
  const create = useRef<HTMLDialogElement>(null)
  const placeholder = useRef<HTMLDialogElement>(null)
  const isProposalPipeline = destination === proposalPipelinePath
  const isTasks = destination === 'tasks'
  const isPipeline = destination === 'sales-pipeline' || isProposalPipeline
  const isDealDetails = destination.startsWith('deal-details/')
  const isCreateProposal = destination.startsWith('create-proposal/')
  const usesPipelineSidebar = isPipeline || isDealDetails || isCreateProposal
  const sidebarCollapsed = (usesPipelineSidebar ? pipelineSidebarOverride : dashboardSidebarOverride) ?? compactDashboard

  function commit(change: (previous: CrmRecords) => CrmRecords) {
    try {
      const previous = currentRecords.current
      const next = change(previous)
      if (next === previous) return false
      const updated = saveRecords(localStorage, previous, next)
      currentRecords.current = updated
      setRecords(updated)
      setStorageError('')
      return true
    } catch (error) {
      setStorageError(error instanceof Error ? error.message : 'Changes could not be saved.')
      return false
    }
  }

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
    function syncLocation(event: HashChangeEvent) {
      const route = window.location.hash.slice(1) || 'dashboard'
      const previousRoute = new URL(event.oldURL).hash.slice(1) || 'dashboard'
      if (route !== previousRoute && details.current?.open) {
        detailTrigger.current = null
        details.current.close()
      }
      setDestination(route)
      setFeedback(current => current?.route === route ? current : undefined)
    }
    window.addEventListener('hashchange', syncLocation)
    return () => window.removeEventListener('hashchange', syncLocation)
  }, [])

  useEffect(() => {
    if (!feedback || feedback.route !== destination) return
    const timeout = window.setTimeout(() => setFeedback(undefined), 8000)
    return () => window.clearTimeout(timeout)
  }, [destination, feedback])

  useEffect(() => {
    const fromDetails = /^(deal-details|create-proposal)\//.test(previousDestination.current)
    previousDestination.current = destination
    if (isTasks || isDealDetails || isCreateProposal) {
      window.scrollTo(0, 0)
      document.querySelector<HTMLElement>(isTasks ? '#dashboard h1' : isCreateProposal ? '#create-proposal h1' : '#deal-details h1')?.focus({ preventScroll: true })
      return
    }
    if (fromDetails) {
      const origin = detailOrigin.current
      const top = origin?.destination === destination ? origin.top : isPipeline ? pipelinePagePosition.current : 0
      const frame = window.requestAnimationFrame(() => window.scrollTo(0, top))
      return () => window.cancelAnimationFrame(frame)
    }
    if (window.location.hash) document.getElementById(isPipeline ? 'sales-pipeline' : destination)?.scrollIntoView()
  }, [destination, isTasks, isDealDetails, isCreateProposal, isPipeline])

  useEffect(() => {
    if (!isPipeline || !createdDealId) return
    const action = document.querySelector<HTMLElement>(`#sales-pipeline [data-deal-id="${CSS.escape(createdDealId)}"]`)
    action?.scrollIntoView({ block: 'nearest' })
    setCreatedDealId(undefined)
  }, [createdDealId, isPipeline])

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
  const useNorthstarDemo = !progressByDeal[northstarDemo.id] && !proposalDrafts[northstarDemo.id] && !records.sent[northstarDemo.id]
  const rows = [...deals, ...added].map(withProgress).filter(matches)
  const company = (deal: Deal) => deal.company
  const date = (deal: Deal) => deal.date ?? 'Unavailable'
  function withProgress(deal: Deal): Deal {
    const base = records.edited?.[deal.id] ?? deal
    if (deal.id === northstarDemo.id && useNorthstarDemo && !records.edited?.[deal.id]) return northstarDemo
    const sent = records.sent[deal.id]
    return { ...base, ...progressByDeal[deal.id],
      sentValue: sent ? { totalMinor: sent.totalMinor, currency: sent.draft.currency } : undefined }
  }
  const allDeals = [...boardDeals, ...added].map(withProgress)
  const dashboardExamples = new Set(deals.map(deal => deal.id))
  const liveTaskIds = new Set([...added.map(deal => deal.id), ...Object.keys(records.edited ?? {}), ...Object.keys(progressByDeal)])
  const today = calendarDate()
  const dealsById = new Map(allDeals.map(deal => [deal.id, deal]))
  const taskRecords = [...deals.map(deal => dealsById.get(deal.id) ?? deal),
    ...allDeals.filter(deal => !dashboardExamples.has(deal.id) && liveTaskIds.has(deal.id))]
  const taskSearch = taskQuery.trim().toLowerCase()
  const taskRows: DashboardDeal[] = taskRecords.filter(deal => !!deal.task && deal.stage !== 'Lost' && (isTasks
    ? [deal.task, deal.company, deal.opportunity, deal.destination].some(value => value?.toLowerCase().includes(taskSearch))
    : matches(deal)))
  const followUpRows = taskRows.filter(deal => deal.nextStepDue
    ? deal.nextStepDue >= today
    : dashboardExamples.has(deal.id) && !progressByDeal[deal.id])
  const travelTypes = [...new Set(['Corporate Retreat', ...boardDeals.flatMap(deal => deal.travelType ? [deal.travelType] : [])])].sort()

  function saveDeal(deal: Deal, changes: Partial<Deal>) {
    const updated = { ...deal, ...changes }
    delete updated.sentValue
    return commit(previous => {
      const draft = previous.drafts[deal.id]
      const oldName = defaultDraft(deal).name
      const newName = defaultDraft(updated).name
      const drafts = draft && draft.name === oldName && oldName !== newName
        ? { ...previous.drafts, [deal.id]: { ...draft, name: newName } } : previous.drafts
      return previous.added.some(item => item.id === deal.id)
        ? { ...previous, drafts, added: previous.added.map(item => item.id === deal.id ? updated : item) }
        : { ...previous, drafts, edited: { ...previous.edited, [deal.id]: updated } }
    })
  }
  const countWon = (deals: Deal[]) => deals.filter(deal => deal.stage === 'Won').length
  const won = countWon(allDeals)
  const open = allDeals.filter(isOpenDeal).length
  const pipelineValue = openPipelineValue(allDeals)
  const priorValue = openPipelineValue(priorDemoDeals)
  const monthly = (difference: number) => `${difference >= 0 ? '+' : ''}${difference} this month`
  const priorCad = priorValue.get('CAD') ?? 0
  const growth = priorCad ? Math.round(((pipelineValue.get('CAD') ?? 0) - priorCad) / priorCad * 100) : undefined
  const growthLabel = growth === undefined ? 'Prior-period value unavailable'
    : `${[...pipelineValue.keys()].some(currency => currency !== 'CAD') ? 'CAD ' : ''}${growth >= 0 ? '+' : ''}${growth}% vs last month`
  const dashboardNotes = [monthly(open - priorDemoDeals.filter(isOpenDeal).length), metrics[1].note,
    growthLabel, monthly(won - countWon(priorDemoDeals))]
  const dashboardValues = [
    open,
    allDeals.filter(deal => (deal.stage === 'Proposal' || deal.stage === 'Negotiation') &&
      (records.sent[deal.id] || demoAwaitingResponse.has(deal.id) || (useNorthstarDemo && deal.id === northstarDemo.id))).length,
    formatDealTotals(pipelineValue),
    won,
  ]

  function openDetails(deal: Deal) {
    detailTrigger.current = isPipeline && document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSelectedDeal(deal)
    details.current?.showModal()
  }

  function openFullDetails(deal: Deal) {
    setFeedback(undefined)
    detailOrigin.current = { destination, top: window.scrollY }
    if (isPipeline) pipelinePagePosition.current = window.scrollY
    detailTrigger.current = null
    details.current?.close()
    const page = `deal-details/${encodeURIComponent(deal.id)}`
    window.history.pushState({ dealDetailsOrigin: destination }, '', `#${page}`)
    setDestination(page)
  }

  function backToPipeline(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      !['sales-pipeline', proposalPipelinePath].includes(window.history.state?.dealDetailsOrigin)) return
    event.preventDefault()
    window.history.back()
  }

  function openSentProposal(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const target = event.currentTarget.hash
    window.history.pushState({ sentProposalOrigin: window.location.hash }, '', target)
    setFeedback(undefined)
    setDestination(target.slice(1))
  }

  function backFromSentProposal(event: React.MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
      window.history.state?.sentProposalOrigin !== event.currentTarget.hash) return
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
    const updated = commit(previous => {
      const current = previous.progress[deal.id]
      if ((current?.stage ?? deal.stage) !== deal.stage) return previous
      return {
        ...previous,
        progress: { ...previous.progress, [deal.id]: {
          stage,
          stageTrail: [...(current?.stageTrail ?? deal.stageTrail ?? []), deal.stage],
          task: stageNextSteps[stage],
          timing: undefined,
          nextStepDue: null,
          activity: [{ title: `Moved to ${stage}`, detail: new Date().toISOString() }, ...(current?.activity ?? deal.activity ?? [])],
        } },
      }
    })
    if (updated && stage === 'Qualified') {
      details.current?.close()
      setFeedback({ route: destination, title: 'Opportunity qualified successfully' })
    }
  }

  function openCreate() {
    create.current?.showModal()
    create.current?.querySelector<HTMLInputElement>('input[name="company"]')?.focus({ preventScroll: true })
  }

  function openUnavailable(label: string) {
    setUnavailable(label)
    placeholder.current?.showModal()
  }

  const action = (deal: Deal, label: string) => <button className="details-link" onClick={() => openDetails(boardDeals.find(item => item.id === deal.id) ?? deal)}>{label}</button>
  const attention: Column<Deal>[] = [
    { label: 'Company', width: 19.8, cell: company },
    { label: 'Request/ Proposal Name', width: 19.8, cell: deal => deal.opportunity },
    { label: 'Request Type', width: 14.4, cell: deal => <Badge label={(deal as DashboardDeal).requestType} /> },
    { label: 'Submitted date', width: 19.8, wrap: true, cell: date },
    { label: 'Status', width: 14.4, cell: deal => <Badge label={(deal as DashboardDeal).reviewStatus} /> },
    { label: 'Action', width: 11.8, cell: deal => action(deal, 'Review') },
  ]
  const followUps: Column<DashboardDeal>[] = [
    { label: 'Company', width: isTasks ? 30 : 23.3, wrap: isTasks, cell: company },
    { label: 'Destination', width: isTasks ? 20 : 20.9, cell: deal => deal.destination },
    { label: 'Travel dates', width: isTasks ? 32 : 27.9, wrap: true, cell: deal => deal.travel },
    { label: 'Status', width: isTasks ? 18 : 27.9, cell: deal => <Badge label={progressByDeal[deal.id] ? 'Pending' : deal.followUpStatus} /> },
  ]
  const taskOverview: Column<DashboardDeal>[] = [
    { label: 'Task Name', width: isTasks ? 24 : 25, cell: deal => deal.task },
    { label: 'Company', width: isTasks ? 30 : 24.7, wrap: isTasks, cell: company },
    { label: 'Due date', width: isTasks ? 19 : 20, wrap: true, cell: deal => deal.nextStepDue ? formatCrmDate(deal.nextStepDue) : dashboardExamples.has(deal.id) && !progressByDeal[deal.id] ? date(deal) : '—' },
    { label: 'Priority', width: isTasks ? 12 : 12.8, cell: deal => <Badge label={liveTaskIds.has(deal.id) ? deal.priority : deal.taskPriority} /> },
    { label: 'Status', width: isTasks ? 15 : 17.5, cell: deal => <Badge label={progressByDeal[deal.id] ? 'Pending' : deal.reviewStatus} /> },
  ]
  const dealOverview: Column<Deal>[] = [
    { label: 'Company', width: 19.1, cell: company },
    { label: 'Opportunity', width: 19.1, cell: deal => deal.opportunity },
    { label: 'Deal value', width: 10.2, wrap: true, cell: formatDealValue },
    { label: 'Travellers', width: 11.5, cell: deal => deal.travellers },
    { label: 'Priority', width: 10.2, cell: deal => <Badge label={deal.priority} /> },
    { label: 'Due date', width: 14.7, wrap: true, cell: deal => deal.expectedCloseDate
      ? formatCrmDate(deal.expectedCloseDate) : dashboardExamples.has(deal.id) ? date(deal) : '—' },
    { label: 'Action', width: 15.2, cell: deal => action(deal, 'View deal') },
  ]

  function addOpportunity(deal: Deal) {
    if (!commit(previous => ({ ...previous, added: [...previous.added, deal] }))) return false
    if (!matches(deal)) setQuery('')
    setPipelinePreferences(previous => ({
      ...previous,
      scope: matchesPipelineScope(deal, previous.scope) ? previous.scope : 'All deals',
      travelType: matchesPipelineTravelType(deal, previous.travelType) ? previous.travelType : 'All',
    }))
    setCreatedDealId(deal.id)
    setFeedback({ route: 'sales-pipeline', title: 'Opportunity created successfully' })
    window.location.hash = 'sales-pipeline'
    return true
  }

  const [routePath, routeQuery] = destination.split('?')
  const detailId = isDealDetails || isCreateProposal ? routePath.slice(routePath.indexOf('/') + 1) : undefined
  const detailDeal = detailId ? [...boardDeals, ...added, ...deals].find(deal => encodeURIComponent(deal.id) === detailId) : undefined
  const demoDraft = detailDeal && detailDeal.id === northstarDemo.id && useNorthstarDemo
    ? { ...defaultDraft(northstarDemo), validUntil: '2026-12-20' } : undefined
  const demoTotal = demoDraft && proposalTotal(demoDraft)
  const savedProposal = detailDeal ? (records.sent[detailDeal.id] ?? (demoDraft && demoTotal !== undefined ? {
    id: 'proposal-northstar-retreat', deal: northstarDemo, draft: demoDraft,
    totalMinor: demoTotal, sentAt: '2026-12-07T12:00:00Z',
  } : undefined)) : undefined
  const currentDeal = detailDeal && withProgress(detailDeal)
  const proposalLink = currentDeal && (savedProposal || !['New Inquiry', 'Won', 'Lost'].includes(currentDeal.stage))
    ? `#create-proposal/${encodeURIComponent(currentDeal.id)}${savedProposal ? '?view=sent' : ''}` : undefined
  const activeNav = isProposalPipeline || (isCreateProposal && proposalLink) ||
    (isDealDetails && window.history.state?.dealDetailsOrigin === proposalPipelinePath) ? 'proposals'
    : isDealDetails || isCreateProposal ? 'sales-pipeline'
    : ['sales-pipeline', 'tasks', 'pipeline'].includes(routePath) ? routePath : 'dashboard'

  function sendProposal(deal: Deal, draft: ProposalDraft) {
    const updated = commit(previous => recordSend(previous, deal, draft, new Date()))
    if (updated) {
      const route = `deal-details/${encodeURIComponent(deal.id)}`
      setFeedback({ route, title: 'Proposal sent successfully' })
      window.location.hash = route
    }
    return updated
  }

  return <div className="shell" data-collapsed={sidebarCollapsed} data-view={usesPipelineSidebar ? 'pipeline' : 'dashboard'} data-linked-sidebar={!usesPipelineSidebar || isDealDetails || undefined}>
    <Sidebar collapsed={sidebarCollapsed} toggle={toggleSidebar} current={activeNav}
      proposalLink={`#${proposalPipelinePath}`}
      onPipeline={() => {
        if (activeNav !== 'proposals') return
        setQuery('')
        setPipelinePreferences(previous => ({ ...previous, scope: 'All deals', travelType: 'All' }))
      }}
      onUnavailable={openUnavailable} linkedFrame={!usesPipelineSidebar || isDealDetails} />
    {storageError && <p className="proposal-notice" role="alert">{storageError}</p>}
    {isCreateProposal ? <CreateProposal key={detailId} deal={detailDeal ? withProgress(detailDeal) : undefined}
      draft={detailDeal ? proposalDrafts[detailDeal.id] : undefined}
      sent={savedProposal} route={new URLSearchParams(routeQuery)} onSend={sendProposal} onBackFromSent={backFromSentProposal}
      onDraftChange={changes => {
        if (detailDeal) commit(previous => ({
          ...previous,
          drafts: { ...previous.drafts, [detailDeal.id]: { ...(previous.drafts[detailDeal.id] ?? defaultDraft(detailDeal)), ...changes } },
        }))
      }}
      query={query} onSearch={setQuery} onCreate={() => openCreate()} /> : isDealDetails ? <DealDetailsOverview deal={currentDeal} onBack={backToPipeline} sent={!!savedProposal} proposalLink={proposalLink}
      query={query} onSearch={setQuery} onCreate={() => openCreate()} travelTypes={travelTypes} onSave={saveDeal} onViewProposal={openSentProposal}
      onDismissSend={feedback?.route === destination ? () => setFeedback(undefined) : undefined} /> : <main id={isPipeline ? 'sales-pipeline' : 'dashboard'} className="dashboard flex min-w-0 flex-col">
      <Header query={isTasks ? taskQuery : query} onSearch={isTasks ? setTaskQuery : setQuery}
        onCreate={isTasks ? undefined : openCreate} isPipeline={isPipeline}
        title={isTasks ? 'Tasks & Activities' : undefined}
        searchLabel={isTasks ? 'Search tasks...' : undefined}
        pipelineTitle={isProposalPipeline ? 'Proposals' : undefined}
        subtitle={isTasks ? 'Manage tasks and upcoming follow-ups.' : isProposalPipeline ? 'Proposals filter active. Create or review proposals.' : undefined}
        unavailable={isPipeline && pipelineUnavailable} />
      {isPipeline && feedback?.route === destination && <CrmFeedback overlay tone="success" title={feedback.title} onDismiss={() => setFeedback(undefined)} />}
      {isPipeline ? <SalesPipeline allDeals={allDeals} createdDeals={added.map(withProgress)} sentProposals={records.sent}
        networkError={pipelineUnavailable} onRetry={() => {
          sessionStorage.removeItem('travix-test-pipeline-fail')
          setPipelineUnavailable(false)
        }}
        matches={matches} query={query} clearSearch={() => setQuery('')} onDetails={openDetails} onCreate={openCreate}
        preferences={isProposalPipeline ? { ...pipelinePreferences, scope: proposalScope } : pipelinePreferences}
        onPreferencesChange={preferences => {
          if (preferences.sort !== pipelinePreferences.sort) {
            try { sessionStorage.setItem('travix-pipeline-sort', preferences.sort) }
            catch { /* Sorting still works when session storage is unavailable. */ }
          }
          if (preferences.scope === proposalScope) {
            setPipelinePreferences({ ...preferences, scope: pipelinePreferences.scope })
            if (!isProposalPipeline) window.location.hash = proposalPipelinePath
          } else {
            setPipelinePreferences(preferences)
            if (isProposalPipeline) window.location.hash = 'sales-pipeline'
          }
        }} boardPosition={pipelineBoardPosition} /> : <>
        {!isTasks && <><MetricCards items={metrics.map((metric, index) => ({ ...metric, value: dashboardValues[index], note: dashboardNotes[index] }))} />
        <Panel id="attention" title="Requests & Proposals" icon="dashboard-frame-warning"
          destination={`#deal-details/${northstarDemo.id}`} actionLabel="Open Northstar Consulting deal details">
          <DealTable label="Deals requiring review" columns={attention} rows={rows} minWidth={825} />
        </Panel></>}
        <div className="middle-row grid">
          <Panel id="tasks" title="Today’s Tasks & Upcoming Follow-ups" icon="dashboard-frame-warning" hideDecorativeChevron={isTasks}>
            <DealTable label="Upcoming follow-ups" columns={followUps} rows={followUpRows} minWidth={428} />
          </Panel>
          <Panel id="task-overview" title={isTasks ? 'Opportunities Requiring Attention' : 'Opportunities Requesting attention'} icon="dashboard-frame-calendar" hideDecorativeChevron={isTasks}>
            <DealTable label="Tasks by deal" columns={taskOverview} rows={taskRows} minWidth={560} />
          </Panel>
        </div>
        {!isTasks && <div className="bottom-row grid">
          <Panel id="deals" title="Deal Overview" icon="dashboard-frame-warning" destination="#sales-pipeline">
            <DealTable label="Deal overview" columns={dealOverview} rows={rows} minWidth={782} />
          </Panel>
          <Panel id="pipeline" title="Travel Pipeline" icon="dashboard-frame-chart" destination="#sales-pipeline"><PipelineChart deals={allDeals} /></Panel>
        </div>}
      </>}
    </main>}
    <DealPanel dialog={details} deal={selectedDeal && (allDeals.find(deal => deal.id === selectedDeal.id) ?? withProgress(selectedDeal))} onMove={moveDeal} onDismiss={restoreDetailFocus} onOpenFullDetails={openFullDetails}
      onCreateProposal={deal => { details.current?.close(); window.location.hash = `create-proposal/${encodeURIComponent(deal.id)}` }} />
    <dialog ref={placeholder} className="surface modal" aria-labelledby="unavailable-title">
      <h2 id="unavailable-title">{unavailable}</h2>
      <p className="mb-4">This screen isn’t part of this prototype.</p>
      <form method="dialog"><PrimaryButton type="submit">Back</PrimaryButton></form>
    </dialog>
    <NewOpportunityDrawer dialog={create} onCreate={addOpportunity} travelTypes={travelTypes} />
  </div>
}
