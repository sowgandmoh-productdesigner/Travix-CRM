import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { libraryValue } from './reference.js';
import './dropdown-control.css';

const token = (id, fallback) => libraryValue('VariableID:' + id) ?? fallback;
const length = (id, fallback) => token(id, fallback) + 'px';
const tokens = {
  '--dropdown-radius': length('39:304', 8),
  '--dropdown-inset': length('38:179', 16),
  '--dropdown-gap': length('40:497', 8),
  '--dropdown-option-gap': length('40:498', 4),
  '--dropdown-menu-padding': length('38:176', 4),
  '--dropdown-surface': token('2064:5701', '#fff'),
  '--dropdown-border': token('13:110', '#e5e5e5'),
  '--dropdown-ink': token('13:139', '#171717'),
  '--dropdown-hover': token('2107:1384', '#f5f5f5'),
  '--dropdown-selected': token('2107:1399', '#dbeafe'),
  '--dropdown-focus': token('2132:1024', '#3b82f6'),
};

export function DropdownControl({ label, id, options, value, onChange, disabled = false, compact = false }) {
  const uid = useId();
  const triggerId = id ?? uid;
  const menuId = uid + '-options';
  const trigger = useRef(null);
  const menu = useRef(null);
  const search = useRef({ prefix: '', time: 0 });
  const [active, setActive] = useState(null);
  const open = active !== null && !disabled;
  const selected = Math.max(0, options.findIndex(option => option.value === value));
  const current = Math.min(active ?? selected, options.length - 1);

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = trigger.current;
    const popup = menu.current;
    function position() {
      const rect = anchor.getBoundingClientRect();
      const edge = 8;
      const width = Math.min(Math.max(rect.width, compact ? 180 : 0), window.innerWidth - edge * 2);
      const below = window.innerHeight - rect.bottom - edge * 2;
      const above = rect.top - edge * 2;
      const flip = below < Math.min(240, popup.scrollHeight) && above > below;
      Object.assign(popup.style, {
        left: Math.max(edge, Math.min(rect.left, window.innerWidth - width - edge)) + 'px',
        width: width + 'px',
        maxHeight: Math.min(280, Math.max(0, flip ? above : below)) + 'px',
        top: flip ? 'auto' : rect.bottom + edge + 'px',
        bottom: flip ? window.innerHeight - rect.top + edge + 'px' : 'auto',
      });
    }
    function outside(event) {
      if (!anchor.contains(event.target) && !popup.contains(event.target)) setActive(null);
    }
    position();
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open, compact, options.length]);

  useLayoutEffect(() => {
    const popup = menu.current;
    const option = popup?.children[current];
    if (!option) return;
    if (option.offsetTop < popup.scrollTop) popup.scrollTop = option.offsetTop;
    if (option.offsetTop + option.offsetHeight > popup.scrollTop + popup.clientHeight) {
      popup.scrollTop = option.offsetTop + option.offsetHeight - popup.clientHeight;
    }
  }, [open, current]);

  function choose(index) {
    setActive(null);
    if (options[index] && options[index].value !== value) onChange(options[index].value);
  }

  function keyboard(event) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setActive(open ? Math.max(0, Math.min(current + step, options.length - 1)) : selected);
        break;
      }
      case 'Home':
      case 'End':
        event.preventDefault();
        setActive(event.key === 'Home' ? 0 : options.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) choose(current);
        else setActive(selected);
        break;
      case 'Escape':
        if (!open) break;
        event.preventDefault();
        event.stopPropagation();
        setActive(null);
        break;
      case 'Tab':
        if (open) choose(current);
        break;
      default: {
        if (event.key.length !== 1 || event.altKey || event.ctrlKey || event.metaKey) break;
        const now = Date.now();
        const char = event.key.toLocaleLowerCase();
        const previous = now - search.current.time < 600 ? search.current.prefix : '';
        const prefix = previous === char ? char : previous + char;
        search.current = { prefix, time: now };
        const start = prefix.length === 1 ? current + 1 : current;
        const index = Array.from({ length: options.length }, (_, i) => (start + i) % options.length)
          .find(i => options[i].label.toLocaleLowerCase().startsWith(prefix));
        if (index !== undefined) {
          event.preventDefault();
          setActive(index);
        }
      }
    }
  }

  return <>
    <button type="button" className={'travix-dropdown' + (compact ? ' travix-dropdown--compact' : '')}
      id={triggerId} ref={trigger} role="combobox" aria-label={label} aria-expanded={open}
      aria-controls={open ? menuId : undefined} aria-activedescendant={open ? menuId + '-' + current : undefined}
      disabled={disabled || !options.length} style={tokens} onKeyDown={keyboard} onBlur={() => setActive(null)}
      onClick={() => setActive(open ? null : selected)}>
      <span className="travix-dropdown-value">{options[selected]?.label}</span>
      <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8">
        <path d="m1 1.5 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
    {open && createPortal(
      <div ref={menu} id={menuId} className="travix-dropdown-menu" style={tokens} role="listbox" aria-label={label}
        onMouseDown={event => event.preventDefault()}>
        {options.map((option, index) => <div key={option.value} id={menuId + '-' + index} role="option"
          aria-selected={option.value === value} data-active={index === current}
          onClick={() => { choose(index); trigger.current?.focus(); }}>
          <span>{option.label}</span>{option.value === value && <span aria-hidden="true">✓</span>}
        </div>)}
      </div>, document.body)}
  </>;
}
