import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { CrmFeedback, Header, Icon, PrimaryButton } from './components'
import { DatePicker } from './DatePicker'
import { containConfirmationTab } from './dialog-focus'
import { PipelineSelect } from './prototype'
import type { Deal } from './data'
import { proposalExamples } from './prototype-data'
import { calendarDate, isCalendarDate, priceMinor, proposalTotal, type ProposalDraft, type SentProposal } from './crm-prototype-store'
import './create-proposal.css'

const steps = ['Proposal Details', 'Travel Services', 'Pricing', 'Review']
const services = [
  ['flights', 'Flights', 'Round-trip flights'],
  ['transfer', 'Transfers', 'Airport ↔ Hotel'],
  ['hotel', 'Accommodation', 'Hotel accommodation'],
  ['group', 'Group Activities', 'Team building'],
  ['insurance', 'Travel Insurance', 'For all travelers'],
  ['support', '24/7 Support', 'During the trip'],
] as const
type Service = (typeof services)[number][0]

const nextSteps = [
  ['Create proposal', 'Add travel details, services, and pricing'],
  ['Review & send', 'Verify the proposal and send to the client'],
  ['Deal tracking', 'Monitor the client response and deal progress'],
]

const cobaltSample = {
  proposalType: 'Corporate Travel',
  selected: ['flights', 'hotel', 'transfer', 'support'] as Service[],
  introduction: '<p>We’re pleased to present a customized travel proposal for Cobalt Energy’s Executive Leadership Retreat in Banff, thoughtfully designed to provide a seamless, comfortable, and memorable travel experience for your leadership team. This comprehensive proposal includes round-trip flights, carefully selected hotel accommodation, convenient airport transfers, and dedicated support throughout your journey.</p>',
}

export function defaultDraft(deal: Deal): ProposalDraft {
  return {
    name: `${deal.opportunity} – ${deal.company}`, proposalType: '', validUntil: '',
    introduction: '', selected: [], details: {}, currency: 'CAD', paymentTerms: '',
    pricingNote: '', prices: {}, pricingCurrency: 'CAD',
    ...(deal.id === 'pipeline-0' ? cobaltSample : {}),
    ...proposalExamples[deal.id],
  }
}

type Step = 'details' | 'services' | 'pricing' | 'review'
const stepIds: Step[] = ['details', 'services', 'pricing', 'review']
const currencies = [['CAD', 'CAD – Canadian Dollar'], ['USD', 'USD – US Dollar']]
const paymentTerms = ['50% deposit, 50% before departure']
const priceLabel = (minor: number, currency: string) => new Intl.NumberFormat('en-CA', {
  style: 'currency', currency, currencyDisplay: 'code', minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
}).format(minor / 100)

function serviceDescription(deal: Deal, draft: ProposalDraft, id: Service, fallback: string) {
  if (draft.details[id]) return draft.details[id]
  if (id !== 'hotel' || !deal.departureDate || !deal.returnDate) return fallback
  const nights = (Date.parse(deal.returnDate) - Date.parse(deal.departureDate)) / 86400000
  return nights > 0 ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : fallback
}

function ProposalIcon({ name, size = 24 }: { name: string; size?: number }) {
  return <Icon name={`proposal-${name}`} size={size} />
}

function ProposalCard({ title, icon, children, action }: { title: string; icon: string; children: ReactNode; action?: ReactNode }) {
  return <section className="surface proposal-card" aria-label={title}>
    <header><Icon name={icon} size={icon === 'proposal-money-bills' ? 20 : 24} /><h2>{title}</h2>{action}</header>
    {children}
  </section>
}

function ProposalEdit({ label, onClick, compact = false }: { label: string; onClick: () => void; compact?: boolean }) {
  return <button className="deal-overview-icon-button proposal-edit" type="button" aria-label={label} title={label} onClick={onClick}>
    <Icon name={compact ? 'proposal-edit-sm' : 'deal-overview-edit'} size={compact ? 20 : 24} />
  </button>
}

const formats = [
  ['bold', 'Bold', 'bold'],
  ['italic', 'Italic', 'italic'],
  ['underline', 'Underline', 'underline'],
  ['bullets', 'Bulleted list', 'insertUnorderedList'],
  ['numbered', 'Numbered list', 'insertOrderedList'],
] as const

function ProposalEditor({ initial, onChange }: { initial: string; onChange: (value: string) => void }) {
  const editor = useRef<HTMLDivElement>(null)
  const original = useRef(initial)
  const selection = useRef<Range | null>(null)
  const linkDialog = useRef<HTMLDialogElement>(null)
  const [link, setLink] = useState('')
  const [linkError, setLinkError] = useState('')
  const [activeFormats, setActiveFormats] = useState<string[]>([])
  const [block, setBlock] = useState('p')

  useEffect(() => {
    if (editor.current) editor.current.innerHTML = safeIntroduction(original.current)
  }, [])

  function rememberSelection() {
    const current = window.getSelection()
    if (!current?.rangeCount || !editor.current?.contains(current.anchorNode) || !editor.current.contains(current.focusNode)) return
    selection.current = current.getRangeAt(0).cloneRange()
    setActiveFormats(formats.flatMap(([, , action]) => document.queryCommandState(action) ? [action] : []))
    const format = String(document.queryCommandValue('formatBlock')).toLowerCase()
    setBlock(format === 'h2' || format === 'h3' ? format : 'p')
  }

  function saveContent() {
    if (editor.current) onChange(editor.current.innerHTML)
    rememberSelection()
  }

  function apply(action: string, value?: string) {
    const field = editor.current
    if (!field) return
    field.focus()
    if (selection.current && field.contains(selection.current.commonAncestorContainer)) {
      const current = window.getSelection()
      current?.removeAllRanges()
      current?.addRange(selection.current)
    }
    document.execCommand(action, false, value)
    saveContent()
  }

  function insertLink() {
    try {
      const target = new URL(link.trim())
      if (!['https:', 'http:', 'mailto:'].includes(target.protocol)) throw Error()
      linkDialog.current?.close()
      if (selection.current?.collapsed ?? true) {
        apply('insertText', target.href)
        const caret = window.getSelection()
        const node = caret?.anchorNode
        const end = caret?.anchorOffset ?? 0
        if (node?.nodeType === Node.TEXT_NODE && end >= target.href.length) {
          const range = document.createRange()
          range.setStart(node, end - target.href.length)
          range.setEnd(node, end)
          selection.current = range
        }
      }
      apply('createLink', target.href)
    } catch {
      setLinkError('Enter a valid web or email link.')
    }
  }

  return <div className="proposal-editor">
    <div className="proposal-toolbar" role="group" aria-label="Introduction formatting">
      <label className="proposal-editor-format">
        <select aria-label="Paragraph style" value={block} onChange={event => apply('formatBlock', event.currentTarget.value)}>
          <option value="p">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option>
        </select>
        <ProposalIcon name="format-chevron" size={16} />
      </label>
      {formats.map(([icon, label, action]) => <button key={action} type="button" title={label} aria-label={label}
        aria-pressed={activeFormats.includes(action)} onMouseDown={event => event.preventDefault()} onClick={() => apply(action)}>
        <ProposalIcon name={icon} size={18} />
      </button>)}
      <button type="button" title="Insert link" aria-label="Insert link" onMouseDown={event => event.preventDefault()} onClick={() => {
        rememberSelection()
        setLink('')
        setLinkError('')
        linkDialog.current?.showModal()
      }}><ProposalIcon name="link" size={18} /></button>
    </div>
    <div ref={editor} className="proposal-editor-content" role="textbox" aria-label="Proposal Introduction (client-facing)" aria-multiline="true"
      contentEditable suppressContentEditableWarning onInput={saveContent} onMouseUp={rememberSelection} onKeyUp={rememberSelection}
      onBlur={rememberSelection} onDrop={event => event.preventDefault()} onPaste={event => {
        event.preventDefault()
        document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
        saveContent()
      }} />
    <dialog ref={linkDialog} className="surface modal proposal-link-dialog" aria-labelledby="proposal-link-title">
      <h3 id="proposal-link-title">Insert link</h3>
      <label>Link address<input value={link} autoFocus onChange={event => setLink(event.target.value)} onKeyDown={event => {
        if (event.key === 'Enter') {
          event.preventDefault()
          insertLink()
        }
      }} /></label>
      {linkError && <p role="alert">{linkError}</p>}
      <div><button type="button" onClick={() => linkDialog.current?.close()}>Cancel</button>
        <PrimaryButton onClick={insertLink}>Insert</PrimaryButton></div>
    </dialog>
  </div>
}

const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

function safeIntroduction(html: string) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const allowed = ['P', 'BR', 'DIV', 'SPAN', 'H2', 'H3', 'B', 'STRONG', 'I', 'EM', 'U', 'OL', 'UL', 'LI', 'A']
  for (const node of doc.body.querySelectorAll('*')) {
    if (!allowed.includes(node.tagName)) {
      node.replaceWith(doc.createTextNode(node.textContent ?? ''))
      continue
    }
    const href = node.tagName === 'A' ? node.getAttribute('href') : null
    for (const attribute of [...node.attributes]) node.removeAttribute(attribute.name)
    if (href && /^(https?:\/\/|mailto:)/i.test(href)) node.setAttribute('href', href)
  }
  return doc.body.innerHTML
}

function ProposalFields({ deal, draft, update, step, edit, total, sent }: {
  deal: Deal; draft: ProposalDraft; update: (value: Partial<ProposalDraft>) => void
  step: Step; edit?: (step: Step) => void; total?: number; sent?: boolean
}) {
  const isCobalt = deal.id === 'pipeline-0'
  const selected = draft.selected
  const isReview = step === 'review'
  const showDetails = step === 'details' || step === 'services' || isReview
  const showPricing = step === 'pricing' || isReview
  const accommodation = selected.includes('hotel') ? serviceDescription(deal, draft, 'hotel', isCobalt ? '3 nights (4-star hotel)' : 'Hotel accommodation') : undefined
  const tiles = [
    ['Destination', deal.destination, 'destination'], ['Travel Dates', deal.travel, 'dates'],
    ['Travelers', deal.travellers === undefined ? undefined : `${deal.travellers} People`, 'travellers'],
    ['Travel Type', deal.travelType, 'package'],
  ] as const
  const summary = [
    ['summary-dates', deal.travel], ['summary-location', deal.destination],
    ['summary-people', deal.travellers === undefined ? undefined : `${deal.travellers} people`], ['summary-hotel', accommodation],
  ] as const

  const pricingDetails = <div className="proposal-pricing-details"><ProposalCard title="Pricing Details" icon="proposal-money-bills">
        {isReview ? <dl className="deal-overview-travel proposal-travel-tiles">
          <div><dt>Currency</dt><dd>{draft.currency}</dd></div>
          <div><dt>Payment Terms</dt><dd>{draft.paymentTerms}</dd></div>
          <div><dt>Pricing Note</dt><dd>{draft.pricingNote || 'No additional pricing notes'}</dd></div>
        </dl> : <div className="proposal-fields">
          <label>Currency<select value={draft.currency} onChange={event => {
            const currency = event.target.value
            update({ currency, pricingCurrency: Object.values(draft.prices).some(Boolean) ? '' : currency })
          }}>{currencies.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <div className="proposal-dropdown-field"><span>Payment Terms</span>
            <PipelineSelect field label="Payment Terms" value={draft.paymentTerms} options={paymentTerms}
              onChange={paymentTerms => update({ paymentTerms })} />
          </div>
          <label>Pricing Note<textarea value={draft.pricingNote} onChange={event => update({ pricingNote: event.target.value })} /></label>
          {draft.currency !== draft.pricingCurrency && <div><p role="status">Confirm the prices in {draft.currency}. Currency changes do not convert amounts.</p>
            <PrimaryButton type="button" onClick={() => update({ pricingCurrency: draft.currency })}>Confirm prices</PrimaryButton></div>}
        </div>}
      </ProposalCard></div>

  return <div className="proposal-grid" data-proposal-step={step}>
    <div className="proposal-column">
      {showDetails && <><ProposalCard title="Proposal Information" icon="proposal-paper"
        action={edit && <ProposalEdit label="Edit proposal details" onClick={() => edit('details')} />}>
        {step === 'details' ?
        <div className="proposal-fields">
          <label>Proposal Name<input required value={draft.name} onChange={event => update({ name: event.target.value })} /></label>
          <div className="proposal-field-row">
            <label>Proposal Type<span className="proposal-field-icon">
              <input required list="proposal-types" value={draft.proposalType} placeholder="Select proposal type" onChange={event => update({ proposalType: event.target.value })} />
              <ProposalIcon name="chevron" size={28} />
            </span></label>
            <datalist id="proposal-types"><option value={cobaltSample.proposalType} /></datalist>
            <DatePicker label="Valid Until" value={draft.validUntil} onChange={date => update({ validUntil: date })} formatValue={date => dateLabel.format(date)} />
          </div>
        </div> : <dl className="deal-overview-travel proposal-travel-tiles">
          <div><dt>Proposal Name</dt><dd>{draft.name}</dd></div>
          <div><dt>Proposal Type</dt><dd>{draft.proposalType}</dd></div>
          <div><dt>Valid Until</dt><dd>{draft.validUntil && dateLabel.format(new Date(draft.validUntil + 'T00:00:00Z'))}</dd></div>
        </dl>}
      </ProposalCard>
      <ProposalCard title="Travel Details" icon="proposal-travel">
        <dl className="deal-overview-travel proposal-travel-tiles">{tiles.map(([label, value, icon]) => <div key={label}>
          <dt><Icon name={`deal-overview-${icon}`} size={20} />{label}</dt><dd>{value ?? 'Unavailable'}</dd>
        </div>)}</dl>
      </ProposalCard>
      <ProposalCard title="Included Travel Services" icon="proposal-services"
        action={edit && <ProposalEdit label="Edit travel services" onClick={() => edit('services')} />}>
        {!selected.length && step !== 'services' && <p>No travel services selected.</p>}
        <div className="proposal-service-grid">{services.map(([id, label, description]) => {
          const checked = selected.includes(id)
          if (step !== 'services' && !checked) return null
          const content = <><ProposalIcon name={id} size={20} />
            <span><strong>{label}</strong><small>{serviceDescription(deal, draft, id, description)}</small></span></>
          if (step !== 'services') return <div key={id} className="proposal-service" data-selected={checked}>{content}</div>
          return <label key={id} className="proposal-service" data-selected={checked}>
            {content}
            <input type="checkbox" checked={checked} aria-label={label} onChange={() => update({ selected: checked ? selected.filter(item => item !== id) : [...selected, id] })} />
          </label>
        })}</div>
      </ProposalCard>
      </>}
      {showPricing && <><div className="proposal-pricing-breakdown"><ProposalCard title="Pricing Breakdown" icon="proposal-money-bills"
        action={edit && <ProposalEdit label="Edit pricing" onClick={() => edit('pricing')} compact />}>
        <div className="proposal-price-rows">{services.filter(([id]) => selected.includes(id)).map(([id, label]) => {
          const raw = draft.prices[id] ?? ''
          const amount = priceMinor(raw, draft.currency)
          const invalid = raw !== '' && (!amount || amount < 0)
          return <div className="proposal-price-row" key={id}>
            {isReview ? <span>{label}</span> : <label htmlFor={`price-${id}`}>{label}</label>}
            {isReview ? <span className="proposal-amount-sm">{amount === undefined ? '—' : priceLabel(amount, draft.currency)}</span>
              : <div className="proposal-price-field">
                <input className="proposal-amount-sm" id={`price-${id}`} inputMode="decimal" placeholder="Enter price" value={raw} required
                  aria-invalid={invalid} aria-describedby={invalid ? `price-${id}-error` : undefined}
                  onChange={event => update({ prices: { ...draft.prices, [id]: event.target.value } })} />
                {invalid && <small id={`price-${id}-error`} role="alert">Please enter a valid value.</small>}
              </div>}
          </div>
        })}</div>
        <div className="proposal-total"><span>Total Price</span><strong>{total === undefined ? '—' : priceLabel(total, draft.currency)}</strong></div>
        {total === undefined && <p>Complete all prices to calculate the total.</p>}
      </ProposalCard></div>{step === 'pricing' && pricingDetails}</>}
      {showDetails &&
      <ProposalCard title="Proposal Introduction (client-facing)" icon="proposal-introduction">
        {step === 'details' ? <ProposalEditor initial={draft.introduction} onChange={introduction => update({ introduction })} />
          : <div className="proposal-editor-content" dangerouslySetInnerHTML={{ __html: safeIntroduction(draft.introduction) }} />}
      </ProposalCard>}
    </div>
    <div className="proposal-column proposal-aside">
      <ProposalCard title="Proposal Summary" icon="proposal-paper">
        <div className="proposal-summary">
          <div className="proposal-summary-overview">
            {isCobalt && <img src="/figma/proposal-banff.png" alt="Mountain lake in Banff" width={136} height={175} />}
            {deal.id === 'northstar-retreat' && <img className="proposal-vancouver" src="/figma/proposal-vancouver.png" alt="Vancouver waterfront and mountains" width={197} height={187} />}
            <div className="proposal-summary-facts">
              <h3>{deal.company}</h3><p>{deal.opportunity}</p>
              <ul>{summary.map(([icon, value]) => value && <li key={icon}><ProposalIcon name={icon} size={18} />{value}</li>)}</ul>
            </div>
          </div>
          <div className="proposal-total"><span>{sent ? 'Total Price' : 'Estimated Total'}</span><strong>{total === undefined ? '—' : priceLabel(total, draft.currency)}</strong></div>
        </div>
      </ProposalCard>
      <ProposalCard title="Next Steps" icon="deal-overview-tasks">
        <ol className="proposal-next">{nextSteps.map(([title, description], index) => <li key={title} aria-current={index === (sent ? 2 : isReview ? 1 : 0) ? 'step' : undefined}>
          <div><strong>{title}</strong><p>{description}</p></div>
        </li>)}</ol>
      </ProposalCard>
      {isReview && pricingDetails}
    </div>
  </div>
}

export function CreateProposal({ deal, draft: stored, sent, route, onDraftChange, onSend, query, onSearch, onCreate }: {
  deal?: Deal
  draft?: ProposalDraft
  sent?: SentProposal
  route: URLSearchParams
  onDraftChange: (value: Partial<ProposalDraft>) => void
  onSend: (deal: Deal, draft: ProposalDraft) => boolean
  query: string
  onSearch: (value: string) => void
  onCreate: () => void
}) {
  const [notice, setNotice] = useState('')
  const [sendFailed, setSendFailed] = useState(false)
  const [editFromReview, setEditFromReview] = useState(false)
  const [sending, setSending] = useState(false)
  const pending = useRef(false)
  const confirmation = useRef<HTMLDialogElement>(null)
  const cancelSend = useRef<HTMLButtonElement>(null)
  const sendHeading = useRef<HTMLHeadingElement>(null)
  const sendButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (sending) sendHeading.current?.focus()
  }, [sending])
  const isSentView = route.get('view') === 'sent'
  const visibleDeal = isSentView ? sent?.deal : deal
  const requiresQualification = !isSentView && deal?.stage === 'New Inquiry'
  const draft = isSentView ? sent?.draft : stored ?? (deal && defaultDraft(deal))
  const total = isSentView ? sent?.totalMinor : draft && proposalTotal(draft)
  const detailsValid = !!(draft?.name.trim() && draft.proposalType === 'Corporate Travel' &&
    isCalendarDate(draft.validUntil) && draft.validUntil >= calendarDate())
  const servicesValid = !!draft?.selected.length
  const pricingValid = total !== undefined && !!draft?.paymentTerms.trim()
  const available = !detailsValid ? 0 : !servicesValid ? 1 : !pricingValid ? 2 : 3
  const requested = Math.max(0, stepIds.findIndex(item => item === route.get('step')))
  const active = isSentView ? 3 : Math.min(available, requested)
  const step = stepIds[active]
  const dealPath = deal ? `#deal-details/${encodeURIComponent(deal.id)}` : '#sales-pipeline'
  const draftPath = deal ? `#create-proposal/${encodeURIComponent(deal.id)}` : ''
  const stepPath = (next: Step) => draftPath + (next === 'details' ? '' : `?step=${next}`)

  useEffect(() => {
    if (!isSentView && requested > available) {
      const path = draftPath + (step === 'details' ? '' : `?step=${step}`)
      window.location.replace(path)
    }
  }, [isSentView, requested, available, draftPath, step])

  useEffect(() => {
    if (!sending) return
    const restoreReview = () => {
      if (pending.current && location.hash !== draftPath + '?step=review') {
        history.pushState(null, '', draftPath + '?step=review')
      }
    }
    window.addEventListener('popstate', restoreReview)
    return () => window.removeEventListener('popstate', restoreReview)
  }, [draftPath, sending])

  function go(next: Step) {
    setNotice('')
    window.location.hash = stepPath(next)
  }

  function continueStep() {
    if (step === 'details' && !detailsValid) {
      setNotice('Enter a proposal name, proposal type, and validity date of today or later.')
      return
    }
    if (step === 'services' && !servicesValid) {
      setNotice('Select at least one travel service.')
      return
    }
    if (editFromReview && detailsValid && servicesValid && pricingValid) {
      setEditFromReview(false)
      go('review')
      return
    }
    go(stepIds[active + 1])
  }

  async function send() {
    if (pending.current || !deal || !draft || total === undefined || available !== 3) return
    pending.current = true
    setSending(true)
    await new Promise(resolve => window.setTimeout(resolve, 700))
    pending.current = false
    setSending(false)
    confirmation.current?.close()
    if (import.meta.env.MODE === 'test' && sessionStorage.getItem('travix-test-send-fail') === '1') {
      sessionStorage.removeItem('travix-test-send-fail')
      setSendFailed(true)
      sendButton.current?.focus()
      return
    }
    if (!onSend(deal, draft)) {
      setSendFailed(true)
      sendButton.current?.focus()
    }
  }

  return <main id="create-proposal" className="dashboard deal-overview-page flex min-w-0 flex-col">
    <nav className="deal-overview-breadcrumb proposal-breadcrumb" aria-label="Breadcrumb">
      <a href="#sales-pipeline">Sales Pipeline</a>
      {deal && <><Icon name="deal-overview-breadcrumb" size={16} /><a href={`#deal-details/${encodeURIComponent(deal.id)}`}>{deal.company}</a></>}
      <Icon name="deal-overview-breadcrumb" size={16} /><span aria-current="page">{isSentView ? 'View Proposal' : 'Create Proposal'}</span>
    </nav>
    <Header title={isSentView ? 'View Proposal' : 'Create Proposal'} subtitle={isSentView && visibleDeal ? `Sent to ${visibleDeal.company}.` : visibleDeal ? `Build a tailored travel proposal for ${visibleDeal.company}.` : 'Build a tailored travel proposal.'}
      query={query} onSearch={onSearch} onCreate={onCreate} isPipeline />
    {requiresQualification ? <p className="surface proposal-card">Move this opportunity to Qualified before creating a proposal.</p>
      : visibleDeal && draft ? <form className="proposal-form" noValidate onSubmit={event => {
      event.preventDefault()
      if (step === 'review' || isSentView) return
      continueStep()
    }}>
      <ol className="proposal-steps" aria-label="Proposal progress">{steps.map((label, index) => <li key={label} data-complete={index < active} aria-current={index === active ? 'step' : undefined}>
        <span>{index + 1}</span><strong>{label}</strong>
      </li>)}</ol>
      <ProposalFields key={step} deal={visibleDeal} draft={draft} update={onDraftChange} step={step} total={total} sent={isSentView}
        edit={step === 'review' && !isSentView ? next => { setEditFromReview(true); go(next) } : undefined} />
      {notice && <p role="alert" className="proposal-notice">{notice}</p>}
      {step === 'review' && sendFailed && <CrmFeedback tone="error" title="Failed to send proposal" onDismiss={() => setSendFailed(false)}>
        Your proposal was not sent. Please try again.
      </CrmFeedback>}
      <footer className="surface deal-overview-footer">
        <a href={isSentView || active === 0 ? dealPath : stepPath(stepIds[active - 1])}><Icon name="deal-overview-back" size={24} />Back to {isSentView || active === 0 ? 'Deal Details' : steps[active - 1]}</a>
        {!isSentView && <div><button type="button" aria-disabled="true">Log Activity</button>
          {step === 'review' ? <button ref={sendButton} type="button" className="primary" onClick={() => {
            setNotice('')
            setSendFailed(false)
            confirmation.current?.showModal()
            cancelSend.current?.focus()
          }}>Send Proposal</button>
            : <PrimaryButton type="submit" disabled={step === 'pricing' && !pricingValid}>Continue to {editFromReview && available === 3 ? 'Review' : steps[active + 1]}<Icon name="deal-overview-forward" size={24} /></PrimaryButton>}</div>}
      </footer>
    </form> : <p className="surface proposal-card">{isSentView ? 'This sent proposal is unavailable.' : 'This opportunity is unavailable.'}</p>}
    {draft && visibleDeal && !isSentView && <dialog ref={confirmation} className="surface modal crm-flow-dialog" aria-labelledby="send-title"
      aria-describedby="send-description" data-pending={sending}
      onKeyDown={containConfirmationTab} onClose={() => sendButton.current?.focus()}
      onCancel={event => { if (pending.current) event.preventDefault() }}>
      <header className="crm-flow-dialog-heading">
        <Icon name="proposal-send-file" size={20} />
        <h2 ref={sendHeading} tabIndex={-1} id="send-title">{sending ? 'Sending proposal' : 'Send proposal?'}</h2>
        {!sending && <button type="button" aria-label="Close send confirmation" onClick={() => confirmation.current?.close()}><Icon name="deal-panel-close" size={20} /></button>}
      </header>
      <p id="send-description">{sending ? `Please wait while we send your proposal to ${visibleDeal.company}`
        : 'Are you sure you want to send this proposal to the client? Once sent, the proposal status will be updated to Sent.'}</p>
      <dl className="proposal-fields crm-send-summary"><div><dt>Client</dt><dd>{visibleDeal.company}</dd></div>
        <div><dt>Proposal</dt><dd>{draft.name}</dd></div>
        <div><dt>Total Price</dt><dd>{total === undefined ? '—' : priceLabel(total, draft.currency)}</dd></div></dl>
      <div className="drawer-actions">
        <button ref={cancelSend} type="button" className="drawer-secondary" disabled={sending} onClick={() => confirmation.current?.close()}>Cancel</button>
        <PrimaryButton disabled={sending} onClick={send}>{sending ? <>Sending ... <span className="proposal-spinner"><Icon name="proposal-sending-spinner" size={16} /></span></> : <>Send Proposal<Icon name="deal-overview-forward" size={24} /></>}</PrimaryButton>
      </div>
    </dialog>}
  </main>
}
