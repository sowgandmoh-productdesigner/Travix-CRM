import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useAnchoredPopup } from './anchored-popup'
import { Icon } from './components'

type Option = string | { value: string; label: string }

function searchText(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()
}

const chevrons = {
  filter: ['pipeline-dropdown-chevron', 20],
  field: ['pricing-dropdown-chevron', 20],
  'text-field': ['proposal-type-chevron', 24],
} as const

export function Dropdown({
  label, value, onChange, leadingControl, options, variant = 'field', placeholder,
  required, errorId, disabled, showTrailingIcon = true, className = '', searchName,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  leadingControl?: ReactNode
  options: readonly Option[]
  variant?: 'filter' | 'field' | 'text-field'
  placeholder?: string
  required?: boolean
  errorId?: string
  disabled?: boolean
  showTrailingIcon?: boolean
  className?: string
  searchName?: string
}) {
  const listId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const anchor = searchName ? input : trigger
  const list = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<number>()
  const query = searchName ? searchText(value) : ''
  const matches = options.map(option => typeof option === 'string' ? { value: option, label: option } : option)
    .filter(option => !query || searchText(option.label).includes(query))
  const choices = searchName ? matches.slice(0, 5) : matches
  const expanded = open && (!searchName || choices.length > 0)
  const selected = choices.findIndex(option => option.value === value)
  const current = active ?? Math.max(0, selected)
  const optionId = (index: number) => `${listId}-${index}`
  const dismiss = useCallback(() => setOpen(false), [])
  useAnchoredPopup(expanded, anchor, list, dismiss, true)

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      const target = event.target
      if (target instanceof Node && !anchor.current?.contains(target) && !list.current?.contains(target)) dismiss()
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open, anchor, dismiss])

  useEffect(() => {
    if (open && active !== undefined) list.current?.querySelector('[data-active=true]')?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  function choose(index: number) {
    const option = choices[index]
    if (!option) return
    dismiss()
    anchor.current?.focus({ preventScroll: true })
    onChange(option.value)
  }

  function handleKey(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key
    if (key === 'Escape' && open) {
      event.preventDefault()
      event.stopPropagation()
      dismiss()
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (open) choose(current)
      else {
        setActive(Math.max(0, selected))
        setOpen(true)
      }
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      event.preventDefault()
      const last = choices.length - 1
      const next = key === 'Home' ? 0 : key === 'End' ? last
        : open ? Math.max(0, Math.min(last, current + (key === 'ArrowDown' ? 1 : -1)))
          : selected < 0 && key === 'ArrowUp' ? last : Math.max(0, selected)
      setActive(next)
      setOpen(true)
    } else if (open && key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
      const next = choices.findIndex(option => option.label.toLowerCase().startsWith(key.toLowerCase()))
      if (next >= 0) setActive(next)
    }
  }

  function handleSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && expanded) {
      event.preventDefault()
      event.stopPropagation()
      dismiss()
    } else if (event.key === 'Enter' && expanded && active !== undefined) {
      event.preventDefault()
      choose(active)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!choices.length) return
      event.preventDefault()
      const last = choices.length - 1
      const down = event.key === 'ArrowDown'
      setActive(!expanded || active === undefined ? (down ? 0 : last)
        : Math.max(0, Math.min(last, active + (down ? 1 : -1))))
      setOpen(true)
    }
  }

  const display = choices[selected]?.label ?? placeholder ?? `Select ${label.toLowerCase()}`
  const [chevron, iconSize] = chevrons[variant]
  return <div className={`pipeline-select crm-dropdown ${className}`.trim()} data-dropdown={variant}>
    {searchName ? <input ref={input} className="pipeline-select-trigger" name={searchName} value={value}
      placeholder={placeholder} autoComplete="off" role="combobox" aria-autocomplete="list" aria-label={label}
      aria-describedby={errorId} aria-expanded={expanded} aria-controls={listId}
      aria-invalid={errorId ? true : undefined} aria-required={required} required={required} disabled={disabled}
      aria-activedescendant={expanded && active !== undefined ? optionId(active) : undefined}
      onChange={event => { onChange(event.target.value); setActive(undefined); setOpen(true) }}
      onClick={() => setOpen(true)} onKeyDown={handleSearchKey} onBlur={dismiss}
    /> : <button ref={trigger} className="pipeline-select-trigger" type="button" role="combobox" disabled={disabled}
      aria-label={label} aria-describedby={errorId ? `${listId}-value ${errorId}` : `${listId}-value`}
      aria-expanded={open} aria-controls={listId} aria-invalid={errorId ? true : undefined} aria-required={required}
      aria-activedescendant={open && choices.length ? optionId(current) : undefined} data-placeholder={selected < 0}
      onClick={() => { setActive(undefined); setOpen(!open) }} onKeyDown={handleKey} onBlur={dismiss}>
      <span id={`${listId}-value`}>{variant === 'filter' ? `${label}: ${display}` : display}</span>
      {showTrailingIcon && <Icon name={chevron} size={iconSize} />}
    </button>}
    {variant === 'filter' && <div className="pipeline-filter-icon">{leadingControl ?? <Icon name="pipeline-filter" size={20} />}</div>}
    <div ref={list} id={listId} popover="manual" role="listbox" aria-label={label} className="pipeline-option-list crm-dropdown-popup anchored-popup">
      {choices.map((option, index) => <div key={option.value} id={optionId(index)} role="option" aria-selected={selected === index}
        data-active={active === index} onMouseDown={event => event.preventDefault()} onClick={() => choose(index)}>{option.label}</div>)}
    </div>
  </div>
}
