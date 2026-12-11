import { useId, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Icon, PrimaryButton } from './components'
import { DatePicker } from './DatePicker'
import { Dropdown } from './Dropdown'
import type { Deal } from './data'
import { isCalendarDate } from './crm-prototype-store'
import { formatCrmDate, owners } from './prototype-data'

export type DealEditSection = 'overview' | 'travel'
const priorities = ['High', 'Medium', 'Low'] as const
const notes = (value: string) => value.split(/\r?\n/).map(line => line.trim()).filter(Boolean)

export function EditDealDrawer({ deal, section, travelTypes, onSave, onClose }: {
  deal: Deal
  section: DealEditSection
  travelTypes: string[]
  onSave: (changes: Partial<Deal>) => boolean
  onClose: () => void
}) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [owner, setOwner] = useState(deal.owner ?? '')
  const [priority, setPriority] = useState(deal.priority ?? '')
  const [closeDate, setCloseDate] = useState(deal.expectedCloseDate ?? '')
  const [travelType, setTravelType] = useState(deal.travelType ?? '')
  const [departure, setDeparture] = useState(deal.departureDate ?? '')
  const [arrival, setArrival] = useState(deal.returnDate ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saveFailed, setSaveFailed] = useState(false)
  const overview = section === 'overview'
  const title = overview ? 'Edit Deal Overview' : 'Edit Travel Details'
  const ownerOptions = Object.entries(owners).map(([value, label]) => ({ value, label }))
  if (owner && !ownerOptions.some(option => option.value === owner)) ownerOptions.push({ value: owner, label: owner })
  const errorId = (key: string) => errors[key] ? `${titleId}-${key}` : undefined
  const error = (key: string) => errors[key] && <small id={errorId(key)} role="alert">{errors[key]}</small>

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { element?.close() }
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const value = (name: string) => String(fields.get(name) ?? '').trim()
    const nextErrors: Record<string, string> = {}
    let changes: Partial<Deal>
    if (overview) {
      if (!value('opportunity')) nextErrors.opportunity = 'Enter an opportunity name.'
      if (!value('company')) nextErrors.company = 'Enter an account name.'
      if (closeDate && !isCalendarDate(closeDate)) nextErrors.closeDate = 'Enter a valid expected close date.'
      changes = { opportunity: value('opportunity'), company: value('company'), owner: owner || undefined,
        priority: priorities.find(option => option === priority), expectedCloseDate: closeDate || undefined,
        description: value('description') || undefined }
    } else {
      const travelers = Number(value('travelers'))
      if (!value('destination')) nextErrors.destination = 'Enter a destination.'
      if (!/^\d+$/.test(value('travelers')) || !Number.isSafeInteger(travelers) || travelers < 1) nextErrors.travelers = 'Enter at least one traveler.'
      if (!travelType) nextErrors.travelType = 'Select a travel type.'
      if (!isCalendarDate(departure)) nextErrors.departure = 'Enter a departure date.'
      if (!isCalendarDate(arrival)) nextErrors.arrival = 'Enter a return date.'
      else if (arrival < departure) nextErrors.arrival = 'Return date cannot be before departure date.'
      changes = { destination: value('destination'), travellers: travelers, travelType, departureDate: departure,
        returnDate: arrival, travel: `${formatCrmDate(departure)} – ${formatCrmDate(arrival)}`,
        tripDetails: notes(value('tripDetails')), additionalRequests: notes(value('additionalRequests')) }
    }
    setErrors(nextErrors)
    const first = Object.keys(nextErrors)[0]
    if (first) {
      form.querySelector<HTMLElement>(`[data-edit-field="${first}"] :is(input, button)`)?.focus()
      return
    }
    if (onSave(changes)) onClose()
    else setSaveFailed(true)
  }

  return <dialog ref={dialog} className="deal-drawer opportunity-drawer" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose() }}>
    <header className="drawer-header">
      <div className="drawer-header-controls"><h2 id={titleId}>{title}</h2>
        <button type="button" className="drawer-close grid place-items-center" aria-label={`Close ${title}`} onClick={onClose}><Icon name="deal-panel-close" size={20} /></button>
      </div>
    </header>
    <form onSubmit={submit} className="opportunity-form" noValidate autoComplete="off">
      <div className="drawer-body proposal-fields">
        {overview ? <>
          <div data-edit-field="opportunity"><label>Opportunity Name<input name="opportunity" defaultValue={deal.opportunity} required autoFocus
            aria-invalid={!!errors.opportunity} aria-describedby={errorId('opportunity')} /></label>{error('opportunity')}</div>
          <div data-edit-field="company"><label>Account<input name="company" defaultValue={deal.company} required
            aria-invalid={!!errors.company} aria-describedby={errorId('company')} /></label>{error('company')}</div>
          <div className="proposal-field-row">
            <div className="proposal-dropdown-field"><span>Deal Owner</span><Dropdown variant="text-field" label="Deal Owner" value={owner}
              options={[{ value: '', label: 'Unassigned' }, ...ownerOptions]} onChange={setOwner} placeholder="Select deal owner" /></div>
            <div className="proposal-dropdown-field"><span>Priority</span><Dropdown variant="text-field" label="Priority" value={priority}
              options={[{ value: '', label: 'None' }, ...priorities]} onChange={setPriority} placeholder="Select priority" /></div>
          </div>
          <div data-edit-field="closeDate"><DatePicker label="Expected Close Date" value={closeDate} onChange={setCloseDate} errorId={errorId('closeDate')} />
            {closeDate && <button type="button" className="details-link" onClick={() => setCloseDate('')}>Clear expected close date</button>}{error('closeDate')}</div>
          <label>Description<textarea rows={3} name="description" defaultValue={deal.description} /></label>
        </> : <>
          <div data-edit-field="destination"><label>Destination<input name="destination" defaultValue={deal.destination} required autoFocus
            aria-invalid={!!errors.destination} aria-describedby={errorId('destination')} /></label>{error('destination')}</div>
          <div className="proposal-field-row">
            <div data-edit-field="departure"><DatePicker label="Departure date" value={departure} onChange={setDeparture} errorId={errorId('departure')} />{error('departure')}</div>
            <div data-edit-field="arrival"><DatePicker label="Return date" value={arrival} onChange={setArrival} errorId={errorId('arrival')} />{error('arrival')}</div>
          </div>
          <div data-edit-field="travelers"><label>Number of Travelers<input name="travelers" defaultValue={deal.travellers} inputMode="numeric" required
            aria-invalid={!!errors.travelers} aria-describedby={errorId('travelers')} /></label>{error('travelers')}</div>
          <div data-edit-field="travelType" className="proposal-dropdown-field"><span>Travel Type</span><Dropdown variant="text-field" label="Travel Type" value={travelType}
            options={[...new Set([...travelTypes, ...(deal.travelType ? [deal.travelType] : [])])]} onChange={setTravelType} required errorId={errorId('travelType')} />{error('travelType')}</div>
          <label>Trip Details<textarea rows={3} name="tripDetails" defaultValue={deal.tripDetails?.join('\n')} /></label>
          <label>Additional Requests<textarea rows={3} name="additionalRequests" defaultValue={deal.additionalRequests?.join('\n')} /></label>
        </>}
        {saveFailed && <p role="alert">Changes could not be saved. Your edits are still in this drawer.</p>}
      </div>
      <footer className="drawer-actions">
        <button type="button" className="drawer-secondary" onClick={onClose}>Cancel</button>
        <PrimaryButton type="submit">Save Changes</PrimaryButton>
      </footer>
    </form>
  </dialog>
}
