import type { KeyboardEvent } from 'react'

// These confirmations have only button actions. The heading remains the focus
// target while all actions are disabled during the pending send.
export function containConfirmationTab(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== 'Tab') return
  const actions = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:enabled')]
  const first = actions[0]
  const last = actions.at(-1)
  const active = event.currentTarget.ownerDocument.activeElement
  if (!actions.some(button => button === active) || active === (event.shiftKey ? first : last)) {
    event.preventDefault()
    const next = event.shiftKey ? last : first
    next?.focus()
  }
}
