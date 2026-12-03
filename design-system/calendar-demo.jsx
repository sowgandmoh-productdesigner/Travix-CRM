import React, { useId, useRef, useState } from 'react';
import { calendarIcons } from './calendar-icons.js';
import { libraryValue } from './reference.js';
import './calendar-demo.css';

export function SpecIcon({ name }) {
  const svg = calendarIcons[name];
  const [, width, height] = svg.match(/width="(\d+)" height="(\d+)"/);
  return <span className="calendar-icon" aria-hidden="true" style={{
    width: Number(width), height: Number(height),
    maskImage: 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")',
  }} />;
}

const tokenIds = {
  surface: '2064:5701', border: '13:110', quiet: '2107:1384', hover: '2107:1430',
  blue: '13:137', selected: '2107:1417', today: '2107:1399', text: '13:139',
  muted: '13:138', outside: '2136:1344', white: '44:6', focus: '2132:1024',
  disabledPrimary: '2107:1645', disabledIcon: '2107:1449', disabledSecondary: '2107:1462',
};
const fallback = {
  surface: '#fff', border: '#e5e5e5', quiet: '#f5f5f5', hover: '#e5e5e5',
  blue: '#3b82f6', selected: '#3b82f6', today: '#dbeafe', text: '#171717',
  muted: '#737373', outside: '#737373', white: '#fff', focus: '#3b82f6',
  disabledPrimary: '#dbeafe', disabledIcon: '#2563eb', disabledSecondary: '#a3a3a3',
};
const colours = Object.fromEntries(Object.entries(tokenIds).map(([name, id]) =>
  ['--date-' + name, libraryValue('VariableID:' + id) ?? fallback[name]]));

const monthText = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const fullDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'full' });
const fieldDate = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' });
const initialDate = new Date(2026, 11, 12);
const sameDay = (first, second) => first && second && first.toDateString() === second.toDateString();
const moveDay = (date, amount) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
function moveMonth(date, amount) {
  const next = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const max = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(date.getDate(), max));
  return next;
}

function MonthHeader({ date, onMove, onMonth }) {
  const [choosing, setChoosing] = useState(false);
  const months = Array.from({ length: 12 }, (_, index) => new Date(date.getFullYear(), index, 1));
  return <header className="calendar-header">
    <div className="calendar-month">
      <button type="button" aria-expanded={choosing} onClick={() => setChoosing(value => !value)}>
        {monthText.format(date)}<SpecIcon name="angle-down-small" />
      </button>
      {choosing && <select aria-label="Choose month" value={date.getMonth()} onChange={event => {
        onMonth(months[Number(event.target.value)]);
        setChoosing(false);
      }}>
        {months.map((month, index) => <option key={index} value={index}>{monthText.format(month)}</option>)}
      </select>}
    </div>
    <div className="calendar-nav">
      <button type="button" aria-label="Previous month" onClick={() => onMove(-1)}><SpecIcon name="angle-left-small" /></button>
      <button type="button" aria-label="Next month" onClick={() => onMove(1)}><SpecIcon name="angle-right-small" /></button>
    </div>
  </header>;
}

function DayCell({ date, month, active, selected, today, onSelect, onKeyDown }) {
  return <div role="gridcell" aria-selected={selected}>
    <button type="button" className="calendar-day" data-outside={date.getMonth() !== month}
      aria-current={today ? 'date' : undefined} aria-label={fullDate.format(date)} tabIndex={active ? 0 : -1}
      onClick={() => onSelect(date)} onKeyDown={onKeyDown}>{date.getDate()}</button>
  </div>;
}

function CalendarPanel({ id, date, selected, onMove, onSelect, onClear }) {
  const dayButtons = useRef(new Map());
  const today = new Date();
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const first = moveDay(start, -start.getDay());
  const days = Array.from({ length: 42 }, (_, index) => moveDay(first, index));
  function navigate(event, current) {
    const distance = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7,
      Home: -current.getDay(), End: 6 - current.getDay() }[event.key];
    const next = distance !== undefined ? moveDay(current, distance)
      : event.key === 'PageUp' ? moveMonth(current, event.shiftKey ? -12 : -1)
        : event.key === 'PageDown' ? moveMonth(current, event.shiftKey ? 12 : 1) : null;
    if (!next) return;
    event.preventDefault();
    onMove(next);
    requestAnimationFrame(() => dayButtons.current.get(next.toDateString())?.querySelector('button')?.focus());
  }

  return <section id={id} className="calendar-panel" aria-label="Calendar">
    <MonthHeader date={date} onMove={amount => onMove(moveMonth(date, amount))} onMonth={onMove} />
    <div className="calendar-grid" role="grid" aria-label={monthText.format(date)}>
      <div role="row" className="calendar-weekdays">{days.slice(0, 7).map(day => (
        <span role="columnheader" aria-label={weekday.format(day)} key={day.getDay()}>{weekday.format(day).slice(0, 2)}</span>
      ))}</div>
      {Array.from({ length: 6 }, (_, week) => <div role="row" className="calendar-week" key={week}>
        {days.slice(week * 7, week * 7 + 7).map(day => <div role="presentation" key={day.toDateString()}
          ref={node => {
            if (node) dayButtons.current.set(day.toDateString(), node);
            else dayButtons.current.delete(day.toDateString());
          }}>
          <DayCell date={day} month={date.getMonth()} active={sameDay(day, date)} selected={Boolean(sameDay(day, selected))}
            today={sameDay(day, today)} onSelect={onSelect} onKeyDown={event => navigate(event, day)} />
        </div>)}
      </div>)}
    </div>
    <footer className="calendar-footer">
      <button type="button" onClick={() => onSelect(today)}>Today</button>
      <button type="button" onClick={onClear}>Clear</button>
    </footer>
  </section>;
}

export function CalendarDemo() {
  const panelId = useId();
  const trigger = useRef(null);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(initialDate);
  const [selected, setSelected] = useState(null);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function choose(next) {
    setSelected(next);
    setDate(next);
    close();
  }
  return <div className="calendar-picker" style={colours} onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
    }
  }}>
    <span className="calendar-label">Select Date</span>
    <button type="button" className="calendar-field" ref={trigger} aria-expanded={open} aria-controls={open ? panelId : undefined}
      onClick={() => setOpen(value => !value)} aria-label={'Select date: ' + (selected ? fullDate.format(selected) : 'no date selected')}>
      <span data-placeholder={!selected}>{selected ? fieldDate.format(selected) : 'MM/DD/YYYY'}</span>
      <SpecIcon name="calendar-empty" />
    </button>
    {open && <CalendarPanel id={panelId} date={date} selected={selected} onMove={setDate}
      onSelect={choose} onClear={() => { setSelected(null); close(); }} />}
  </div>;
}

export function GhostButtonDemo() {
  const [size, setSize] = useState('32');
  const [appearance, setAppearance] = useState('primary');
  const [iconOnly, setIconOnly] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [count, setCount] = useState(0);
  return <div className="ghost-demo" style={colours}>
    <button type="button" className="ghost-button" data-appearance={appearance} data-icon-only={iconOnly} disabled={disabled}
      aria-label={iconOnly ? 'Add' : undefined} style={{ '--ghost-size': size + 'px' }} onClick={() => setCount(value => value + 1)}>
      <SpecIcon name="plus" />{!iconOnly && <>Button<SpecIcon name="plus" /></>}
    </button>
    <div className="live-controls">
      <label>Size <select value={size} onChange={event => setSize(event.target.value)}><option value="32">Small</option><option value="40">Medium</option></select></label>
      <label>Appearance <select value={appearance} onChange={event => setAppearance(event.target.value)}><option value="primary">Primary</option><option value="secondary">Secondary</option></select></label>
      <label><input type="checkbox" checked={iconOnly} onChange={event => setIconOnly(event.target.checked)} /> Icon only</label>
      <label><input type="checkbox" checked={disabled} onChange={event => setDisabled(event.target.checked)} /> Disabled</label>
    </div>
    <output aria-live="polite">{count > 0 ? 'Ghost activations: ' + count : ''}</output>
  </div>;
}
