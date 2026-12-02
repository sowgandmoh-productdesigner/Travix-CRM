import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Header, Icon, PrimaryButton } from './components'
import type { Deal } from './data'
import './create-proposal.css'

const steps = ['Proposal Details', 'Travel Services', 'Pricing', 'Review']
const services = [
  ['flights', 'Flights', 'Round-trip flights'],
  ['hotel', 'Accommodation', '3 nights, 4-star hotel'],
  ['transfer', 'Airport Transfers', 'To/from hotel & airport'],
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

export type ProposalDraft = {
  name: string
  proposalType: string
  validUntil: string
  selected: Service[]
  introduction: string
}

const cobaltSample = {
  proposalType: 'Corporate Travel',
  validUntil: '2024-11-13',
  selected: ['flights', 'hotel', 'transfer', 'support'] as Service[],
  introduction: '<p>We’re pleased to present a customized travel proposal for Cobalt Energy’s Executive Leadership Retreat, including round-trip flights, hotel accommodation, airport transfers, and dedicated support during your trip to Banff.</p>',
}

function ProposalIcon({ name, size = 24 }: { name: string; size?: number }) {
  return <Icon name={`proposal-${name}`} size={size} />
}

function ProposalCard({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  return <section className="surface proposal-card" aria-label={title}>
    <header><Icon name={icon} size={24} /><h2>{title}</h2></header>
    {children}
  </section>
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
    if (editor.current) editor.current.innerHTML = original.current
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

function ProposalFields({ deal, draft, update }: { deal: Deal; draft?: Partial<ProposalDraft>; update: (value: Partial<ProposalDraft>) => void }) {
  const isCobalt = deal.id === 'pipeline-0'
  const selected = draft?.selected ?? (isCobalt ? cobaltSample.selected : [])
  const validUntil = draft?.validUntil ?? (isCobalt ? cobaltSample.validUntil : '')
  const accommodation = isCobalt && selected.includes('hotel') ? '3 nights (4-star hotel)' : undefined
  const tiles = [
    ['Destination', deal.destination, 'destination'], ['Travel Dates', deal.travel, 'dates'],
    ['Travelers', deal.travellers === undefined ? undefined : `${deal.travellers} People`, 'travellers'],
    ['Travel Type', deal.travelType, 'package'],
  ] as const
  const summary = [
    ['summary-dates', deal.travel], ['summary-location', deal.destination],
    ['summary-people', deal.travellers === undefined ? undefined : `${deal.travellers} people`], ['summary-hotel', accommodation],
  ] as const

  return <div className="proposal-grid">
    <div className="proposal-column">
      <ProposalCard title="Proposal Information" icon="proposal-paper">
        <div className="proposal-fields">
          <label>Proposal Name<input required value={draft?.name ?? `${deal.opportunity} – ${deal.company}`} onChange={event => update({ name: event.target.value })} /></label>
          <div className="proposal-field-row">
            <label>Proposal Type<span className="proposal-field-icon">
              <input list="proposal-types" value={draft?.proposalType ?? (isCobalt ? cobaltSample.proposalType : '')} placeholder="Select proposal type" onChange={event => update({ proposalType: event.target.value })} />
              <ProposalIcon name="chevron" size={28} />
            </span></label>
            <datalist id="proposal-types"><option value={cobaltSample.proposalType} /></datalist>
            <label>Valid Until<span className="proposal-field-icon proposal-date">
              <span aria-hidden="true">{validUntil ? dateLabel.format(new Date(validUntil)) : 'Select a date'}</span>
              <ProposalIcon name="date-field" size={28} />
              <input type="date" value={validUntil} onInput={event => update({ validUntil: event.currentTarget.value })} />
            </span></label>
          </div>
        </div>
      </ProposalCard>
      <ProposalCard title="Travel Details" icon="proposal-travel">
        <dl className="deal-overview-travel proposal-travel-tiles">{tiles.map(([label, value, icon]) => <div key={label}>
          <dt><Icon name={`deal-overview-${icon}`} size={20} />{label}</dt><dd>{value ?? 'Unavailable'}</dd>
        </div>)}</dl>
      </ProposalCard>
      <ProposalCard title="Included Travel Services" icon="proposal-services">
        <div className="proposal-service-grid">{services.map(([id, label, description]) => {
          const checked = selected.includes(id)
          return <label key={id} className="proposal-service" data-selected={checked}>
            <ProposalIcon name={id} size={20} />
            <span><strong>{label}</strong><small>{id === 'hotel' && !isCobalt ? 'Hotel accommodation' : description}</small></span>
            <input type="checkbox" checked={checked} aria-label={label} onChange={() => update({ selected: checked ? selected.filter(item => item !== id) : [...selected, id] })} />
          </label>
        })}</div>
      </ProposalCard>
      <ProposalCard title="Proposal Introduction (client-facing)" icon="proposal-introduction">
        <ProposalEditor initial={draft?.introduction ?? (isCobalt ? cobaltSample.introduction : '')} onChange={introduction => update({ introduction })} />
      </ProposalCard>
    </div>
    <div className="proposal-column proposal-aside">
      <ProposalCard title="Proposal Summary" icon="proposal-paper">
        <div className="proposal-summary">
          <div className="proposal-summary-overview">
            {isCobalt && <img src="/figma/proposal-banff.png" alt="Mountain lake in Banff" width={136} height={175} />}
            <div className="proposal-summary-facts">
              <h3>{deal.company}</h3><p>{deal.opportunity}</p>
              <ul>{summary.map(([icon, value]) => value && <li key={icon}><ProposalIcon name={icon} size={18} />{value}</li>)}</ul>
            </div>
          </div>
          <div className="proposal-total"><span>Estimated Total</span><strong>{deal.value ?? 'Unavailable'}</strong></div>
        </div>
      </ProposalCard>
      <ProposalCard title="Next Steps" icon="deal-overview-tasks">
        <ol className="proposal-next">{nextSteps.map(([title, description], index) => <li key={title} aria-current={index === 0 ? 'step' : undefined}>
          <div><strong>{title}</strong><p>{description}</p></div>
        </li>)}</ol>
      </ProposalCard>
    </div>
  </div>
}

export function CreateProposal({ deal, draft, onDraftChange, query, onSearch, onCreate }: {
  deal?: Deal
  draft?: Partial<ProposalDraft>
  onDraftChange: (value: Partial<ProposalDraft>) => void
  query: string
  onSearch: (value: string) => void
  onCreate: () => void
}) {
  const [notice, setNotice] = useState('')

  return <main id="create-proposal" className="dashboard deal-overview-page flex min-w-0 flex-col">
    <nav className="deal-overview-breadcrumb proposal-breadcrumb" aria-label="Breadcrumb">
      <a href="#sales-pipeline">Sale Pipeline</a>
      {deal && <><Icon name="deal-overview-breadcrumb" size={16} /><a href={`#deal-details/${encodeURIComponent(deal.id)}`}>{deal.company}</a></>}
      <Icon name="deal-overview-breadcrumb" size={16} /><span aria-current="page">Create Proposal</span>
    </nav>
    <Header title="Create Proposal" subtitle={deal ? `Build a tailored travel proposal for ${deal.company}.` : 'Build a tailored travel proposal.'}
      query={query} onSearch={onSearch} onCreate={onCreate} isPipeline />
    {deal ? <form className="proposal-form" onSubmit={event => {
      event.preventDefault()
      setNotice('Draft saved for this session. Travel Services is not available yet.')
    }}>
      <ol className="proposal-steps" aria-label="Proposal progress">{steps.map((label, index) => <li key={label} aria-current={index === 0 ? 'step' : undefined}>
        <span>{index + 1}</span><strong>{label}</strong>
      </li>)}</ol>
      <ProposalFields deal={deal} draft={draft} update={onDraftChange} />
      <footer className="surface deal-overview-footer">
        <a href="#sales-pipeline"><Icon name="deal-overview-back" size={24} />Back to Pipeline</a>
        <div><button type="button" aria-disabled="true">Log Activity</button>
          <PrimaryButton type="submit">Continue to Travel Services<Icon name="deal-overview-forward" size={24} /></PrimaryButton></div>
      </footer>
      {notice && <p role="status" className="proposal-notice">{notice}</p>}
    </form> : <p className="surface proposal-card">This opportunity is unavailable.</p>}
  </main>
}
