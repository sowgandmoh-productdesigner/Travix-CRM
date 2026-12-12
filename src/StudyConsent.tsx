import { useEffect, useRef, useState } from 'react'
import { PrimaryButton } from './components'
import { containConfirmationTab } from './dialog-focus'
import { rememberDecision, startStudy, studyDecision, withdrawStudy } from './study'

export function StudyConsent({ onAccept }: { onAccept: () => void }) {
  const [decision, setDecision] = useState(studyDecision)
  const [recordingUnavailable, setRecordingUnavailable] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const declineButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (decision || !dialog.current || dialog.current.open) return
    dialog.current.showModal()
    declineButton.current?.focus()
  }, [decision])

  useEffect(() => {
    if (decision !== 'accepted') return
    let active = true
    void startStudy().then(started => {
      if (!active) return
      if (started) onAccept()
      else setRecordingUnavailable(true)
    })
    return () => { active = false }
    // Run once for each affirmative decision.
  }, [decision])

  function decide(accept: boolean) {
    const next = accept && rememberDecision('accepted') ? 'accepted' : 'declined'
    if (next === 'declined') rememberDecision(next)
    dialog.current?.close()
    setDecision(next)
  }

  if (decision === 'accepted' && recordingUnavailable) {
    return <p className="surface fixed bottom-4 right-4 z-10" role="status">Study recording is unavailable in this browser profile.</p>
  }
  if (decision === 'accepted') {
    return <button className="drawer-secondary fixed bottom-4 right-4 z-10" type="button" onClick={withdrawStudy}>Stop study recording</button>
  }
  if (decision === 'declined') return null
  return <dialog ref={dialog} className="surface modal crm-flow-dialog" aria-labelledby="study-consent-title"
    aria-describedby="study-consent-description" onKeyDown={containConfirmationTab}
    onCancel={event => { event.preventDefault(); decide(false) }}>
    <header className="crm-flow-dialog-heading"><h2 id="study-consent-title">Record this usability session?</h2></header>
    <p id="study-consent-description">
      If you accept, Microsoft Clarity records your interactions, clicks, scrolling and navigation for usability research.
      Use fictional test information only. You can use the CRM without recording and can stop recording at any time.
    </p>
    <div className="drawer-actions">
      <button ref={declineButton} className="drawer-secondary" type="button" onClick={() => decide(false)}>Decline</button>
      <PrimaryButton onClick={() => decide(true)}>Accept recording</PrimaryButton>
    </div>
  </dialog>
}
