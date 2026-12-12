import { useEffect, useRef, useState, type FormEvent, type RefObject } from 'react'
import { Icon, PrimaryButton } from './components'
import { DatePicker } from './DatePicker'
import { Dropdown } from './Dropdown'
import { containConfirmationTab } from './dialog-focus'
import { isCalendarDate, priceMinor } from './crm-prototype-store'
import { boardDeals, formatCrmDate } from './prototype-data'
import type { Deal } from './data'

const fields = [
  ['opportunity', 'Opportunity name', 'Enter opportunity name'],
  ['company', 'Company name', 'Enter company name'],
  ['destination', 'Destination', 'Enter destination'],
  ['travelType', 'Travel Type', 'Select travel type'],
  ['travelers', 'Number of travelers', 'Enter number of travelers'],
  ['budget', 'Estimated budget', 'Enter estimated Budget'],
] as const

const destinationCities = [...new Set(boardDeals.flatMap(deal => deal.destination ? [deal.destination] : []))]
  .sort((first, second) => first.localeCompare(second))

export function NewOpportunityDrawer({ dialog, travelTypes, onCreate }: {
  dialog: RefObject<HTMLDialogElement | null>
  travelTypes: string[]
  onCreate: (deal: Deal) => boolean
}) {
  const confirm = useRef<HTMLDialogElement>(null)
  const keepEditing = useRef<HTMLButtonElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const leaveTo = useRef<string | null>(null)
  const [departure, setDeparture] = useState('')
  const [arrival, setArrival] = useState('')
  const [travelType, setTravelType] = useState('')
  const [destination, setDestination] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  function openDiscardConfirmation() {
    if (confirm.current?.open) return
    confirm.current?.showModal()
    keepEditing.current?.focus()
  }
  useEffect(() => {
    function hasEdits() {
      const inputs = form.current && new FormData(form.current)
      return !!(departure || arrival || (inputs && fields.some(([name]) => inputs.get(name))))
    }
    function guardHashChange(event: HashChangeEvent) {
      if (!dialog.current?.open || !hasEdits()) return
      event.stopImmediatePropagation()
      leaveTo.current = location.hash
      history.replaceState(history.state, '', event.oldURL)
      openDiscardConfirmation()
    }
    function guardUnload(event: BeforeUnloadEvent) {
      if (!dialog.current?.open || !hasEdits()) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('hashchange', guardHashChange, true)
    window.addEventListener('beforeunload', guardUnload)
    return () => {
      window.removeEventListener('hashchange', guardHashChange, true)
      window.removeEventListener('beforeunload', guardUnload)
    }
  }, [departure, arrival, dialog])

  function close() {
    dialog.current?.close()
    form.current?.reset()
    setDeparture('')
    setArrival('')
    setTravelType('')
    setDestination('')
    setErrors({})
  }

  function requestClose() {
    const inputs = form.current && new FormData(form.current)
    if (departure || arrival || (inputs && fields.some(([name]) => inputs.get(name)))) {
      openDiscardConfirmation()
      return
    }
    close()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const inputs = new FormData(event.currentTarget)
    const value = (name: string) => String(inputs.get(name) ?? '').trim()
    const nextErrors: Record<string, string> = {}
    for (const [name, label] of fields.slice(0, 4)) if (!value(name)) nextErrors[name] = `${label} is required.`
    const travelers = Number(value('travelers'))
    if (!/^\d+$/.test(value('travelers')) || !Number.isSafeInteger(travelers) || travelers < 1) {
      nextErrors.travelers = 'Enter at least one traveler.'
    }
    const budget = value('budget') ? priceMinor(value('budget'), 'CAD') : undefined
    if (value('budget') && budget === undefined) nextErrors.budget = 'Enter a valid nonnegative budget.'
    if (!isCalendarDate(departure)) nextErrors.departure = 'Enter a departure date.'
    if (!isCalendarDate(arrival)) nextErrors.arrival = 'Enter a return date.'
    else if (arrival < departure) nextErrors.arrival = 'Return date cannot be before departure date.'
    setErrors(nextErrors)
    const first = Object.keys(nextErrors)[0]
    if (first) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(`[data-opportunity-field="${first}"] :is(input:not([type=hidden]), button)`)?.focus())
      return
    }
    const created = onCreate({
      id: crypto.randomUUID(),
      company: value('company'),
      opportunity: value('opportunity'),
      destination: value('destination'),
      travelType: value('travelType'),
      travellers: travelers,
      departureDate: departure,
      returnDate: arrival,
      travel: `${formatCrmDate(departure)} – ${formatCrmDate(arrival)}`,
      value: budget === undefined ? undefined : new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' }).format(budget / 100),
      stage: 'New Inquiry',
      date: new Intl.DateTimeFormat('en-US', { dateStyle: 'long' }).format(new Date()),
      task: 'Review travel request',
      activity: [{ title: 'Opportunity created', detail: new Date().toISOString() }],
    })
    if (created) close()
  }

  return <>
    <dialog ref={dialog} className="deal-drawer opportunity-drawer" aria-labelledby="create-title" onCancel={event => {
      event.preventDefault()
      requestClose()
    }} onClick={event => {
      if (event.target !== event.currentTarget) return
      const bounds = event.currentTarget.getBoundingClientRect()
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) requestClose()
    }}>
      <header className="drawer-header">
        <div className="drawer-header-controls"><h2 id="create-title">New Opportunity</h2>
          <button type="button" className="drawer-close grid place-items-center" aria-label="Close New Opportunity" onClick={requestClose}><Icon name="deal-panel-close" size={20} /></button>
        </div>
        <p>Enter the details of a new corporate travel request</p>
      </header>
      <form ref={form} onSubmit={submit} noValidate autoComplete="off" className="opportunity-form">
        <div className="drawer-body proposal-fields opportunity-fields">
          {fields.map(([name, label, placeholder]) => {
            const errorId = errors[name] ? `opportunity-${name}-error` : undefined
            return <div className="opportunity-field" key={name} data-opportunity-field={name}>
              {name === 'destination' ? <>
                <span>{label} *</span>
                <Dropdown variant="text-field" label={label} value={destination} options={destinationCities}
                  onChange={setDestination} searchName={name} placeholder="Search for a city"
                  required errorId={errorId} />
              </> : name === 'travelType' ? <>
                <span>{label} *</span>
                <Dropdown variant="text-field" label={label} value={travelType} options={travelTypes}
                  onChange={setTravelType} placeholder={placeholder} required errorId={errorId} showTrailingIcon={false} />
                <input type="hidden" name={name} value={travelType} />
              </> : <label>{label}{name !== 'budget' && ' *'}
                <input name={name} placeholder={placeholder} required={name !== 'budget'} autoComplete="off" autoFocus={name === 'opportunity'}
                  inputMode={name === 'travelers' ? 'numeric' : name === 'budget' ? 'decimal' : undefined}
                  aria-invalid={errorId ? true : undefined} aria-describedby={errorId} />
              </label>}
              {errorId && <small id={errorId} role="alert">{errors[name]}</small>}
            </div>
          })}
          <div className="proposal-field-row">
            <div data-opportunity-field="departure" aria-describedby={errors.departure ? 'opportunity-departure-error' : undefined}>
              <DatePicker label="Departure date *" value={departure} onChange={setDeparture} errorId={errors.departure ? 'opportunity-departure-error' : undefined} />
              {errors.departure && <small id="opportunity-departure-error" role="alert">{errors.departure}</small>}
            </div>
            <div data-opportunity-field="arrival" aria-describedby={errors.arrival ? 'opportunity-arrival-error' : undefined}>
              <DatePicker label="Return date *" value={arrival} onChange={setArrival} errorId={errors.arrival ? 'opportunity-arrival-error' : undefined} />
              {errors.arrival && <small id="opportunity-arrival-error" role="alert">{errors.arrival}</small>}
            </div>
          </div>
        </div>
        <footer className="drawer-actions">
          <button className="drawer-secondary" type="button" onClick={requestClose}>Cancel</button>
          <PrimaryButton type="submit">Create opportunity<Icon name="deal-overview-forward" size={24} /></PrimaryButton>
        </footer>
      </form>
    </dialog>
    <dialog ref={confirm} className="surface modal crm-flow-dialog" aria-labelledby="discard-title" aria-describedby="discard-description"
      onKeyDown={containConfirmationTab} onCancel={() => { leaveTo.current = null }}>
      <header className="crm-flow-dialog-heading"><Icon name="opportunity-discard-warning" size={20} />
        <h2 id="discard-title">Discard unsaved changes?</h2>
        <button type="button" aria-label="Close discard confirmation" onClick={() => { leaveTo.current = null; confirm.current?.close() }}><Icon name="deal-panel-close" size={20} /></button>
      </header>
      <p id="discard-description">You have unsaved changes. If you leave now, your changes will be lost.</p>
      <div className="drawer-actions">
        <button type="button" className="drawer-secondary crm-discard" onClick={() => {
          const destination = leaveTo.current
          leaveTo.current = null
          confirm.current?.close()
          close()
          if (destination !== null) location.hash = destination
        }}>Discard Changes</button>
        <PrimaryButton ref={keepEditing} onClick={() => { leaveTo.current = null; confirm.current?.close() }}>Keep Editing</PrimaryButton>
      </div>
    </dialog>
  </>
}
