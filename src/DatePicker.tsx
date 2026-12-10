import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Icon } from './components'
import { useAnchoredPopup } from './anchored-popup'
import './date-picker.css'

const monthHeading = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const dayLabel = new Intl.DateTimeFormat('en-US', { dateStyle: 'full', timeZone: 'UTC' })
const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'long', timeZone: 'UTC' })
const weeks = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const months = Array.from({ length: 12 }, (_, index) => monthLabel.format(calendarDate(2026, index)))

function calendarDate(year: number, month: number, day = 1) {
  return new Date(Date.UTC(year, month, day))
}

function iso(date: Date) {
  return date.toISOString().slice(0, 10)
}

function todayDate() {
  const now = new Date()
  return calendarDate(now.getFullYear(), now.getMonth(), now.getDate())
}

function moveMonth(date: Date, offset: number) {
  const month = date.getUTCMonth() + offset
  const year = date.getUTCFullYear()
  const lastDay = calendarDate(year, month + 1, 0).getUTCDate()
  return calendarDate(year, month, Math.min(date.getUTCDate(), lastDay))
}

export function DatePicker({ label, value, onChange, formatValue, errorId, icon = 'opportunity-date-field' }: {
  label: string
  value: string
  onChange: (value: string) => void
  formatValue?: (date: Date) => string
  errorId?: string
  icon?: 'opportunity-date-field' | 'proposal-valid-until'
}) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const focusDay = useRef(false)
  const [open, setOpen] = useState(false)
  const [activeMonth, setActiveMonth] = useState<number | null>(null)
  const [active, setActive] = useState(todayDate)
  const dismiss = useCallback(() => {
    setActiveMonth(null)
    setOpen(false)
  }, [])
  useAnchoredPopup(open, field, panel, dismiss)
  const today = todayDate()
  const year = active.getUTCFullYear()
  const month = active.getUTCMonth()
  const first = calendarDate(year, month)
  const days = Array.from({ length: 42 }, (_, index) => calendarDate(year, month, 1 - first.getUTCDay() + index))
  const chosen = value ? new Date(value + 'T00:00:00Z') : null

  function chooseMonth(index: number) {
    setActive(moveMonth(active, index - month))
    setActiveMonth(null)
  }

  function handleMonthKey(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event
    if (key === 'Escape' && activeMonth !== null) {
      event.stopPropagation()
      event.preventDefault()
      setActiveMonth(null)
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (activeMonth === null) setActiveMonth(month)
      else chooseMonth(activeMonth)
    } else if (key === 'Home' || key === 'End' || key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      if (key === 'Home' || key === 'End') setActiveMonth(key === 'Home' ? 0 : months.length - 1)
      else setActiveMonth(activeMonth === null ? month : Math.max(0, Math.min(months.length - 1, activeMonth + (key === 'ArrowDown' ? 1 : -1))))
    } else if (activeMonth !== null && key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const match = months.findIndex(name => name.toLowerCase().startsWith(key.toLowerCase()))
      if (match >= 0) {
        event.preventDefault()
        setActiveMonth(match)
      }
    }
  }

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (!event.composedPath().includes(root.current as EventTarget)) {
        dismiss()
      }
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, dismiss])

  useEffect(() => {
    if (!open || !focusDay.current) return
    focusDay.current = false
    root.current?.querySelector<HTMLButtonElement>(`[data-date="${iso(active)}"]`)?.focus({ preventScroll: true })
  }, [open, active])

  useEffect(() => {
    if (activeMonth !== null) root.current?.querySelector('[data-month-active=true]')?.scrollIntoView({ block: 'nearest' })
  }, [activeMonth])

  function openCalendar() {
    if (open) {
      dismiss()
      return
    }
    setActive(chosen ?? today)
    focusDay.current = true
    setOpen(true)
  }

  function close() {
    dismiss()
    field.current?.focus({ preventScroll: true })
  }

  function select(value: string) {
    onChange(value)
    close()
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, date: Date) {
    const offset: Record<string, number> = {
      ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -date.getUTCDay(), End: 6 - date.getUTCDay(),
    }
    const delta = offset[event.key]
    if (delta === undefined && event.key !== 'PageUp' && event.key !== 'PageDown') return
    event.preventDefault()
    const step = (event.key === 'PageUp' ? -1 : 1) * (event.shiftKey ? 12 : 1)
    focusDay.current = true
    setActive(delta === undefined ? moveMonth(date, step) : calendarDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + delta))
  }

  return <div className="date-picker" ref={root} onKeyDown={event => {
    if (open && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }} onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) dismiss()
  }}>
    <span className="date-picker-label" id={id + '-label'}>{label}</span>
    <button ref={field} type="button" className="date-picker-field" aria-labelledby={id + '-label ' + id + '-value'}
      aria-invalid={errorId ? true : undefined} aria-describedby={errorId}
      aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id + '-panel' : undefined} onClick={openCalendar}>
      <span id={id + '-value'}>{chosen ? formatValue?.(chosen) ?? value.slice(5).replace('-', '/') + '/' + value.slice(0, 4) : 'MM/DD/YYYY'}</span>
      <Icon name={icon} size={24} />
    </button>
    <div ref={panel} popover="manual" className="date-picker-panel anchored-popup" id={id + '-panel'} role="dialog" aria-label={`${label} calendar`}>
      <header className="date-picker-month">
        <div className="date-picker-month-select">
          <button type="button" className="date-picker-month-trigger" role="combobox"
            aria-label="Calendar month" aria-describedby={id + '-month-value'} aria-expanded={activeMonth !== null}
            aria-controls={id + '-months'} aria-activedescendant={activeMonth === null ? undefined : id + '-month-' + activeMonth}
            onClick={() => setActiveMonth(activeMonth === null ? month : null)} onKeyDown={handleMonthKey} onBlur={() => setActiveMonth(null)}>
            <span id={id + '-month-value'}>{monthHeading.format(first)}</span>
            <Icon name="date-picker-month" size={16} />
          </button>
          <div id={id + '-months'} role="listbox" aria-label="Calendar month" className="pipeline-option-list date-picker-month-options" hidden={activeMonth === null} inert={activeMonth === null}>
            {months.map((name, index) => <div key={name} id={id + '-month-' + index} role="option" aria-selected={month === index}
              data-active={activeMonth === index} data-month-active={activeMonth === index}
              onMouseDown={event => event.preventDefault()} onClick={() => chooseMonth(index)}>{name} {year}</div>)}
          </div>
        </div>
        <div className="date-picker-month-navigation">
          <button type="button" aria-label="Previous month" onClick={() => setActive(moveMonth(active, -1))}><Icon name="date-picker-previous" size={24} /></button>
          <button type="button" aria-label="Next month" onClick={() => setActive(moveMonth(active, 1))}><Icon name="date-picker-next" size={24} /></button>
        </div>
      </header>
      <div className="date-picker-calendar" aria-label={monthHeading.format(first)}>
        {weeks.map(name => <span key={name} className="date-picker-weekday" aria-label={name}>{name.slice(0, 2)}</span>)}
        {days.map(date => {
          const key = iso(date)
          return <button type="button" key={key} data-date={key} data-outside={date.getUTCMonth() !== month}
            aria-label={dayLabel.format(date)} aria-current={key === iso(today) ? 'date' : undefined} aria-pressed={key === value}
            tabIndex={key === iso(active) ? 0 : -1} onKeyDown={event => navigate(event, date)} onClick={() => select(key)}>{date.getUTCDate()}</button>
        })}
      </div>
      <footer className="date-picker-actions">
        <button type="button" onClick={() => select(iso(today))}>Today</button>
        <button type="button" onClick={() => select('')}>Clear</button>
      </footer>
    </div>
  </div>
}
