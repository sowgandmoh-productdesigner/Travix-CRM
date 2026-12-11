import type { Deal } from './data'

export const serviceIds = ['flights', 'transfer', 'hotel', 'group', 'insurance', 'support'] as const
export type ServiceId = typeof serviceIds[number]
export type ProposalDraft = {
  name: string
  proposalType: string
  validUntil: string
  introduction: string
  introductionFormat?: 'text'
  selected: ServiceId[]
  details: Partial<Record<ServiceId, string>>
  currency: string
  paymentTerms: string
  pricingNote: string
  prices: Partial<Record<ServiceId, string>>
  pricingCurrency: string
}
export type SentProposal = {
  id: string
  deal: Deal
  draft: ProposalDraft
  totalMinor: number
  sentAt: string
}
export type DealProgress = Partial<Pick<Deal, 'stage' | 'stageTrail' | 'activity' | 'task' | 'timing' | 'nextStepDue' | 'stageNotes'>>
export type CrmRecords = {
  version: 1
  revision: number
  added: Deal[]
  edited?: Record<string, Deal>
  progress: Record<string, DealProgress>
  drafts: Record<string, ProposalDraft>
  sent: Record<string, SentProposal>
}

const key = 'travix-crm-prototype'
export const emptyRecords: CrmRecords = { version: 1, revision: 0, added: [], progress: {}, drafts: {}, sent: {} }
const stages = ['New Inquiry', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
const isString = (value: unknown): value is string => typeof value === 'string'
const isService = (value: unknown): value is ServiceId => serviceIds.some(id => id === value)
const validKey = (value: string) => /^[\w-]+$/.test(value) && !Object.hasOwn(Object.prototype, value)

function isRecord(value: unknown, check: (item: unknown) => boolean): boolean {
  return isObject(value) && Object.entries(value).every(([id, item]) => validKey(id) && check(item))
}

function isProgress(value: unknown): boolean {
  return isObject(value) &&
    (value.stage === undefined || stages.some(stage => stage === value.stage)) &&
    (value.stageTrail === undefined || (Array.isArray(value.stageTrail) && value.stageTrail.every(isString))) &&
    (value.activity === undefined || (Array.isArray(value.activity) && value.activity.every(item =>
      isObject(item) && isString(item.title) && (item.detail === undefined || isString(item.detail))))) &&
    ['task', 'timing'].every(field => value[field] === undefined || isString(value[field])) &&
    (value.nextStepDue === undefined || value.nextStepDue === null || isString(value.nextStepDue)) &&
    (value.stageNotes === undefined || isRecord(value.stageNotes, isString) ||
      (isObject(value.stageNotes) && Object.entries(value.stageNotes).every(([stage, note]) => stages.includes(stage) && isString(note))))
}

function isDeal(value: unknown): boolean {
  if (!isObject(value)) return false
  const text = ['date', 'destination', 'travel', 'value', 'owner', 'travelType', 'priority', 'expectedCloseDate', 'description', 'departureDate', 'returnDate']
  return isProgress(value) && isString(value.id) && validKey(value.id) && isString(value.company) &&
    isString(value.opportunity) && isString(value.stage) &&
    text.every(field => value[field] === undefined || isString(value[field])) &&
    (value.travellers === undefined || (Number.isSafeInteger(value.travellers) && Number(value.travellers) > 0)) &&
    ['tripDetails', 'additionalRequests'].every(field => value[field] === undefined ||
      (Array.isArray(value[field]) && value[field].every(isString))) &&
    (value.primaryContact === undefined || (isObject(value.primaryContact) && isString(value.primaryContact.name) &&
      (value.primaryContact.role === undefined || isString(value.primaryContact.role)))) &&
    (value.checklist === undefined || (Array.isArray(value.checklist) && value.checklist.every(item =>
      isObject(item) && isString(item.title) && ['Completed', 'In Progress', 'To Do'].some(status => status === item.status))))
}

function isDraft(value: unknown): boolean {
  const text = ['name', 'proposalType', 'validUntil', 'introduction', 'currency', 'paymentTerms', 'pricingNote', 'pricingCurrency']
  return isObject(value) && text.every(field => isString(value[field])) &&
    (value.introductionFormat === undefined || value.introductionFormat === 'text') &&
    Array.isArray(value.selected) && value.selected.every(isService) &&
    new Set(value.selected).size === value.selected.length &&
    [value.details, value.prices].every(record => isObject(record) &&
      Object.entries(record).every(([id, item]) => isService(id) && isString(item)))
}

export function readRecords(storage: Pick<Storage, 'getItem'>): CrmRecords {
  const raw = storage.getItem(key)
  if (raw === null) return emptyRecords
  const value: unknown = JSON.parse(raw)
  if (!isObject(value) || value.version !== 1 || !Number.isSafeInteger(value.revision) || Number(value.revision) < 1 ||
    !Array.isArray(value.added) || !value.added.every(isDeal) ||
    new Set(value.added.map(deal => deal.id)).size !== value.added.length ||
    (value.edited !== undefined && (!isObject(value.edited) || !Object.entries(value.edited).every(([id, deal]) =>
      isDeal(deal) && (deal as Deal).id === id))) ||
    !isRecord(value.progress, isProgress) || !isRecord(value.drafts, isDraft) ||
    !isRecord(value.sent, item => isObject(item) && isString(item.id) && isDeal(item.deal) && isDraft(item.draft) &&
      isString(item.sentAt) && Number.isFinite(Date.parse(item.sentAt)) && Number.isSafeInteger(item.totalMinor) && Number(item.totalMinor) >= 0)) {
    throw Error('Saved CRM data could not be read. Your existing data has been kept.')
  }
  return value as CrmRecords
}

export function saveRecords(storage: Pick<Storage, 'getItem' | 'setItem'>, previous: CrmRecords, next: CrmRecords) {
  if (readRecords(storage).revision !== previous.revision) {
    throw Error('CRM data changed in another tab. Reload before making more changes.')
  }
  const updated = { ...next, revision: previous.revision + 1 }
  storage.setItem(key, JSON.stringify(updated))
  return updated
}

export function calendarDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(part => String(part).padStart(2, '0')).join('-')
}

export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

export function priceMinor(value: string, currency: string): number | undefined {
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())) return
  try {
    const digits = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2
    const [whole, decimals = ''] = value.trim().split('.')
    const amount = Number(whole + decimals.padEnd(digits, '0'))
    if (decimals.length <= digits && Number.isSafeInteger(amount)) return amount
  } catch {
    return undefined
  }
}

export function proposalTotal(draft: ProposalDraft): number | undefined {
  if (!draft.selected.length || draft.currency !== draft.pricingCurrency) return
  let total = 0
  for (const service of draft.selected) {
    const amount = priceMinor(draft.prices[service] ?? '', draft.currency)
    // No approved included or complimentary flag exists in the supplied variants.
    if (amount === undefined || amount === 0) return
    total += amount
  }
  if (Number.isSafeInteger(total)) return total
}

export function followUpDate(sent: Date) {
  const due = new Date(sent)
  let businessDays = 3
  while (businessDays > 0) {
    due.setDate(due.getDate() + 1)
    if (due.getDay() !== 0 && due.getDay() !== 6) businessDays--
  }
  return calendarDate(due)
}

export function recordSend(records: CrmRecords, deal: Deal, draft: ProposalDraft, now: Date): CrmRecords {
  const totalMinor = proposalTotal(draft)
  if (records.sent[deal.id] || deal.stage === 'New Inquiry' || deal.stage === 'Lost' || totalMinor === undefined ||
    !draft.name.trim() || draft.proposalType !== 'Corporate Travel' || !draft.paymentTerms.trim() ||
    !isCalendarDate(draft.validUntil) || draft.validUntil < calendarDate(now)) return records
  const snapshot = { id: `proposal-${deal.id}`, deal: structuredClone(deal), draft: structuredClone(draft), totalMinor, sentAt: now.toISOString() }
  return {
    ...records,
    sent: { ...records.sent, [deal.id]: snapshot },
    progress: { ...records.progress, [deal.id]: {
      ...records.progress[deal.id], stage: 'Proposal',
      stageTrail: deal.stage === 'Proposal' ? deal.stageTrail : [...(deal.stageTrail ?? []), deal.stage],
      stageNotes: { ...deal.stageNotes, Proposal: 'The proposal has been sent to the client and is awaiting a response.' },
      task: 'Follow up with the client', nextStepDue: followUpDate(now),
      activity: [{ title: 'Proposal sent', detail: snapshot.sentAt }, ...(deal.activity ?? [])],
    } },
  }
}
