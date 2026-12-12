declare const __TRAVIX_STUDY_HOST__: string

const participants = ['PILOT', 'U01', 'U02', 'U03'] as const
type Participant = typeof participants[number]
type Decision = 'accepted' | 'declined'
type Clarity = ((...args: unknown[]) => void) & { q?: unknown[][] }
const client = window as Window & { clarity?: Clarity }
const isStudyPreview = !!__TRAVIX_STUDY_HOST__ && location.host === __TRAVIX_STUDY_HOST__ && location.protocol === 'https:'
const project = import.meta.env.VITE_TRAVIX_CLARITY_PROJECT_ID
const identityKey = 'travix-study-v1-participant'
const decisionKey = 'travix-study-v1-decision'
let optedIn = false
let startupAttempted = false

function validate(value: unknown): Participant | undefined {
  return participants.find(id => id === value)
}

function resolveParticipant() {
  if (!isStudyPreview) return
  try {
    const url = new URL(location.href)
    const ids = url.searchParams.getAll('tester')
    if (!ids.length) return validate(sessionStorage.getItem(identityKey))
    const id = ids.length === 1 ? validate(ids[0]) : undefined
    const previous = sessionStorage.getItem(identityKey)
    if (!id || previous !== id) {
      sessionStorage.removeItem(identityKey)
      sessionStorage.removeItem(decisionKey)
    }
    if (id) sessionStorage.setItem(identityKey, id)
    history.replaceState(history.state, '', location.pathname + location.hash)
    return id
  } catch {
    return undefined
  }
}

export const participant = resolveParticipant()
export const studyConsentAvailable = !!participant && typeof project === 'string' && /^[a-z0-9]{10}$/.test(project)

export function recordsStorage() {
  if (!isStudyPreview) return localStorage
  const prefix = `travix-study-v1-${participant ?? 'guest'}-`
  return {
    getItem: (key: string) => sessionStorage.getItem(prefix + key),
    setItem: (key: string, value: string) => sessionStorage.setItem(prefix + key, value),
  }
}

export function studyDecision(): Decision | undefined {
  if (!studyConsentAvailable) return
  try {
    const value = sessionStorage.getItem(decisionKey)
    if (value === 'accepted' || value === 'declined') return value
  } catch {
    // Storage restrictions leave tracking off.
  }
}

export function rememberDecision(value: Decision) {
  try {
    sessionStorage.setItem(decisionKey, value)
    return true
  } catch {
    return false
  }
}

function call(...args: unknown[]) {
  try { client.clarity?.(...args) } catch { /* CRM actions take priority. */ }
}

type StudyEvent =
  | 'study_started' | 'dashboard_viewed' | 'new_opportunity_opened'
  | 'opportunity_form_started' | 'opportunity_validation_error' | 'opportunity_created' | 'opportunity_cancelled'
  | 'pipeline_viewed' | 'pipeline_search_used' | 'pipeline_filter_used' | 'opportunity_selected'
  | 'deal_details_viewed' | 'create_proposal_clicked' | 'proposal_started'
  | 'proposal_introduction_edited' | 'travel_services_updated' | 'pricing_updated'
  | 'proposal_validation_error' | 'proposal_saved' | 'proposal_reviewed' | 'proposal_edit_returned'
  | 'send_proposal_clicked' | 'proposal_sent' | 'deal_tracking_viewed' | 'deal_status_viewed'
  | 'form_validation_error' | 'submission_failed' | 'navigation_error'

export function studyEvent(event: StudyEvent, deal?: 'created' | 'example') {
  if (!optedIn) return
  call('event', event)
  if (deal === 'created') call('event', `${event}_study_opportunity`)
}

export async function startStudy() {
  if (!studyConsentAvailable || studyDecision() !== 'accepted' || !navigator.locks) return false
  try {
    return await navigator.locks.request('travix-study-v1-recording-owner', () => {
      if (studyDecision() !== 'accepted') return false
      if (startupAttempted) return optedIn
      const key = 'travix-study-v1-recording-owner'
      const owner = localStorage.getItem(key)
      if (owner && owner !== participant) return false
      localStorage.setItem(key, participant!)
      return loadClarity()
    })
  } catch {
    return false
  }
}

function loadClarity() {
  if (client.clarity || document.querySelector('script[src^="https://www.clarity.ms/tag/"]')) return false
  startupAttempted = true
  try {
    const queue: Clarity = (...args) => { queue.q!.push(args) }
    queue.q = []
    client.clarity = queue
    call('consentv2', { analytics_Storage: 'granted', ad_Storage: 'denied' })
    call('set', 'participant_id', participant)
    call('set', 'study_name', 'Travix_Usability_Test_V1')
    call('set', 'environment', 'preview')
    call('set', 'participant_type', participant === 'PILOT' ? 'pilot' : 'participant')
    optedIn = true
    try {
      if (!sessionStorage.getItem(`${identityKey}-started-${participant}`)) {
        studyEvent('study_started')
        sessionStorage.setItem(`${identityKey}-started-${participant}`, '1')
      }
    } catch { /* Optional session marker. */ }

    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.clarity.ms/tag/${project}`
    script.referrerPolicy = 'no-referrer'
    script.addEventListener('error', () => { optedIn = false; queue.q = [] }, { once: true })
    const firstScript = document.scripts[0]
    firstScript.parentNode!.insertBefore(script, firstScript)
    return true
  } catch {
    optedIn = false
    return false
  }
}

export function withdrawStudy() {
  optedIn = false
  if (!rememberDecision('declined')) {
    // Leave the study identity behind if the browser won't save the decision.
    try { sessionStorage.removeItem(identityKey) } catch { /* Storage unavailable. */ }
  }
  if (startupAttempted) {
    if (client.clarity?.q) client.clarity.q = []
    call('consentv2', { analytics_Storage: 'denied', ad_Storage: 'denied' })
  }
  // ConsentV2 alone permits cookieless collection. Unload the recording runtime.
  location.reload()
}
