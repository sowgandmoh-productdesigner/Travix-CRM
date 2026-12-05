import { DropdownControl } from './dropdown-control.jsx';
import React, { useState } from 'react';
import { libraryValue } from './reference.js';
import { CalendarDemo, GhostButtonDemo } from './calendar-demo.jsx';

export function PrimaryButton({ height = '32', disabled = false, showFocus = false, onClick }) {
  return <button type="button" className="live-button" data-focus-example={showFocus || undefined} style={{
      '--button-default': libraryValue('VariableID:2107:1417'),
      '--button-hover': libraryValue('VariableID:2107:1418'),
      '--button-pressed': libraryValue('VariableID:2107:1419'),
      '--button-disabled': libraryValue('VariableID:2107:1421'),
      '--button-label': libraryValue('VariableID:2107:1427'),
      '--button-focus-ring': libraryValue('VariableID:2132:1024'),
      '--button-height': height + 'px',
      '--button-radius': libraryValue('VariableID:39:304') + 'px',
      '--button-focused': libraryValue('VariableID:2107:1420'),
    }} disabled={disabled} onClick={onClick}>Button</button>;
}

function ButtonDemo() {
  const [height, setHeight] = useState('32');
  const [disabled, setDisabled] = useState(false);
  const [activations, setActivations] = useState(0);
  return <>
    <PrimaryButton height={height} disabled={disabled} onClick={() => setActivations(count => count + 1)} />
    <div className="live-controls">
      <label>Size <DropdownControl label="Button size" value={height} onChange={setHeight}
        options={[{ value: '32', label: 'Small' }, { value: '40', label: 'Medium' }]} /></label>
      <label><input type="checkbox" checked={disabled} onChange={event => setDisabled(event.target.checked)} /> Disabled</label>
    </div>
    <output className="feedback-text" aria-live="polite">{activations > 0 ? 'Activations: ' + activations : ''}</output>
  </>;
}

function TextAreaDemo() {
  const [value, setValue] = useState('');
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  return <>
    <div className="live-form" style={{ width: 312 }}>
      <label htmlFor="demo-description">Description</label>
      <textarea id="demo-description" maxLength={500} aria-describedby="demo-hint" placeholder="Enter a description..."
        value={value} disabled={disabled} readOnly={readOnly} onChange={event => setValue(event.target.value)} />
      <div className="counter"><small id="demo-hint">Add details about this opportunity. Maximum 500 characters.</small><output aria-hidden="true">{value.length}/500</output></div>
    </div>
    <div className="live-controls">
      <label><input id="demo-disabled" type="checkbox" checked={disabled} onChange={event => setDisabled(event.target.checked)} /> Disabled</label>
      <label><input id="demo-readonly" type="checkbox" checked={readOnly} onChange={event => setReadOnly(event.target.checked)} /> Read-only</label>
    </div>
  </>;
}

function BadgeDemo() {
  const [label, setLabel] = useState('Text');
  return <>
    <span className="live-badge">{label || 'Text'}</span>
    <div className="live-controls"><label htmlFor="badge-text">Badge label</label>
      <input id="badge-text" value={label} maxLength={24} type="search" onChange={event => setLabel(event.target.value)} />
    </div>
  </>;
}

const demos = {
  Calendar: [CalendarDemo, 'Open the Date Picker to browse months, select a day, or clear the value.'],
  Buttons: [ButtonDemo, 'Filled Primary button with the optional icons hidden. Tab to the Button to see its keyboard focus ring.'],
  Badges: [BadgeDemo, 'Large Blue badge with the icon hidden.'],
  'Text Area': [TextAreaDemo, 'Edit a description and try disabled and read-only behavior. The source preview above shows the original state artwork.'],
};

export function LiveDemo({ name }) {
  if (!Object.hasOwn(demos, name)) return null;
  const [Demo, description] = demos[name];
  return <>
    <h3 style={{ marginTop: 24 }}>Try it live</h3>
    <p className="muted">{description}</p>
    <div className="preview"><div className="stage" id="live-stage"><Demo /></div></div>
    {name === 'Buttons' && <>
      <h3 className="preview-spec-heading">Try Ghost Buttons</h3>
      <p className="muted">Change size and appearance, switch to an icon-only button, or try its disabled state.</p>
      <div className="preview"><div className="stage"><GhostButtonDemo /></div></div>
    </>}
  </>;
}
