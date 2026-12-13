import { deals, type Deal } from './data'
import { demoTravelDetails } from './demo-travel-details'
import { calendarDate, type ProposalDraft } from './crm-prototype-store'

export const stages = [
  { name: 'New Inquiry', next: 'Qualified', icon: 'pipeline-dot-inquiry', color: 'var(--color-brand)', probability: 10 },
  { name: 'Qualified', next: undefined, icon: 'pipeline-dot-qualified', color: 'var(--color-brand-border)', probability: 30 },
  { name: 'Proposal', next: 'Negotiation', icon: 'pipeline-dot-proposal', color: 'var(--color-pipeline-proposal)', probability: 50 },
  { name: 'Negotiation', next: 'Won', icon: 'pipeline-dot-negotiation', color: 'var(--color-pipeline-negotiation)', probability: 75 },
  { name: 'Won', next: undefined, icon: 'pipeline-dot-won', color: 'var(--color-pipeline-won)', probability: 100 },
] as const

export type PipelineStage = (typeof stages)[number]['name']

export function isOpenDeal(deal: Deal) {
  return stages.some(({ name }) => name !== 'Won' && name === deal.stage)
}

export const dealValueCurrency = (deal: Deal) => deal.sentValue?.currency ?? 'CAD'

export function dealValueMinor(deal: Deal) {
  return deal.sentValue?.totalMinor ?? Math.round((Number(deal.value?.replace(/[^\d.]/g, '')) || 0) * 100)
}

export function formatDealAmount(totalMinor: number, currency: string, showCode = currency !== 'CAD') {
  return new Intl.NumberFormat('en-CA', {
    style: 'currency', currency, currencyDisplay: showCode ? 'code' : 'narrowSymbol',
    minimumFractionDigits: totalMinor % 100 === 0 ? 0 : 2,
  }).format(totalMinor / 100)
}

export function formatDealValue(deal: Deal) {
  return deal.sentValue ? formatDealAmount(dealValueMinor(deal), dealValueCurrency(deal), true) : deal.value
}

export function dealValuesByCurrency(deals: readonly Deal[]) {
  const totals = new Map<string, number>()
  for (const deal of deals) {
    const currency = dealValueCurrency(deal)
    totals.set(currency, (totals.get(currency) ?? 0) + dealValueMinor(deal))
  }
  return totals
}

export function formatDealTotals(totals: ReadonlyMap<string, number>) {
  if (!totals.size) return formatDealAmount(0, 'CAD')
  return [...totals.keys()].sort().map(currency =>
    formatDealAmount(totals.get(currency) ?? 0, currency, totals.size > 1 || currency !== 'CAD')).join(' / ')
}

export function openPipelineValue(deals: readonly Deal[]) {
  return dealValuesByCurrency(deals.filter(isOpenDeal))
}

export const stageNextSteps: Record<PipelineStage, string> = {
  'New Inquiry': 'Confirm the travel requirements',
  Qualified: 'Prepare travel proposal',
  Proposal: 'Create and send proposal',
  Negotiation: 'Review outstanding terms with the client',
  Won: 'Confirm booking and handoff arrangements',
}

export function getDealDueDate(deal?: Deal) {
  return deal?.nextStepDue === null ? undefined : deal?.nextStepDue ?? deal?.timing?.split(' · ')[0]
}

const crmDateFormat = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', dateStyle: 'medium' })

export function formatCrmDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.valueOf()) ? crmDateFormat.format(date) : value
}

const sampleCards = [
  ["Proposal","Package","High","Cobalt Energy","Executive Leadership Retreat","$14,000",10,"Banff","Feb 3 – Feb 6, 2025","SB","Create and send proposal","Nov 13, 2024 · 3d in stage"],
  ["New Inquiry","Hotels","Medium","Vantage Media","Event Crew Travel","$6,500",18,"Las Vegas","Jan 6 – Jan 10","ML","Discovery call","Nov 15 · 1d in stage"],
  ["New Inquiry","Event","Medium","Meridian Health","Medical Conference Travel","$5,500",14,"Chicago","Dec 2 – Dec 5","ML","Discovery call","Nov 13 · 2d in stage"],
  ["New Inquiry","Flights","Low","Brightline Logistics","Quarterly Site Visits","$4,200",6,"Vancouver","Jan 12 – Jan 14","DR","Qualify budget","Nov 14 · 1d in stage"],
  ["Qualified","Package","Medium","Summit Legal LLP","Partner Offsite","$12,000",16,"Barcelona","Feb 18 – Feb 22","DR","Gather traveler profiles","Nov 8 · 6d in stage"],
  ["Qualified","Package","Low","Northstar Technologies","Group Travel Request","$18,000",12,"Tokyo","Nov 18 – Nov 25","PK","Client meeting","Nov 7 · 4d in stage"],
  ["Qualified","Flights","Medium","Orion Retail","Buyer Trips – Spring Market","$8,000",9,"Milan","Feb 21 – Feb 27","OS","Check fare options","Nov 9 · 2d in stage"],
  ["Proposal","Package","High","Horizon Consulting","Corporate Travel Package","$48,000",20,"London","Nov 10 – Nov 15","PK","Review travel request","Nov 5 · 5d in stage"],
  ["Proposal","Event","Medium","Keystone Pharma","Sales Kickoff 2027","$10,000",45,"Orlando","Jan 19 – Jan 22","ML","Send revised proposal","Nov 10 · 3d in stage"],
  ["Negotiation","Flights","Medium","Atlas Manufacturing","Annual Flight Contract","$62,000",35,"Paris","Nov 14 – Nov 20","PK","Proposal follow-up","Nov 6 · 7d in stage"],
  ["Negotiation","Program","High","Lumen Bank","Annual Travel Program","$5,000",25,"Toronto","Ongoing 2027","DR","Final pricing review","Nov 11 · 9d in stage"],
  ["Won","Package","Medium","Apex Engineering","Project Site Travel","$12,500",22,"Calgary","Dec 8 – Dec 19","PK","Send booking confirmations","Nov 8 · 1d in stage"],
  ["Won","Flights","Medium","Tidewater Shipping","Crew Rotation Flights","$11,000",30,"Singapore","Monthly","DR","Kickoff call","Nov 9 · 4d in stage"],
  ["Won","Event","Low","Evergreen Foods","Trade Show Travel","$9,000",14,"Frankfurt","Dec 1 – Dec 5","OS","Issue tickets","Nov 12 · 2d in stage"],
  ["Won","Package","Low","Nova Insurance","Incentive Trip","$8,300",12,"Cancún","Jan 14 – Jan 18","ML","Collect traveler details","Nov 13 · 6d in stage"],
] as const

const sampleDealDetails: Record<string, Pick<Deal, 'primaryContact' | 'activity' | 'expectedCloseDate' | 'description' | 'tripDetails' | 'additionalRequests' | 'checklist' | 'stageNotes'>> = {
  'pipeline-0': {
    primaryContact: { name: 'Laura Chen', role: 'Executive Assistant to CEO' },
    expectedCloseDate: 'Feb 15, 2025',
    description: "Annual leadership retreat for Cobalt Energy's executive team, including travel, accommodation",
    tripDetails: [
      'Round-trip flights (Toronto ⇄ Calgary)',
      'Hotel accommodation (3 nights, 4-star)',
      'Airport transfers (Calgary ⇄ Banff)',
    ],
    additionalRequests: [
      'Meeting space for one half-day',
      'Outdoor team-building activity',
      'Flexible flight times (morning preferred)',
      'Include travel insurance for all',
    ],
    checklist: [
      { title: 'Confirm travel dates and destination', status: 'Completed' },
      { title: 'Collect traveler list', status: 'In Progress' },
      { title: 'Prepare proposal', status: 'To Do' },
      { title: 'Schedule client review', status: 'To Do' },
    ],
    stageNotes: { Proposal: 'A proposal is being prepared for the client review.' },
    activity: [
      { title: 'Moved to Proposal' },
      { title: 'Moved to New Inquiry', detail: '3 days ago' },
      { title: 'Travel inquiry received from Laura Chen', detail: 'Logged by Sam Brown' },
    ],
  },
}

const northstar: Deal = {
  id: 'northstar-retreat', stage: 'New Inquiry', company: 'Northstar Consulting',
  opportunity: 'Corporate Leadership Retreat', value: '$15,000', travellers: 12,
  destination: 'Vancouver', departureDate: '2027-01-15', returnDate: '2027-01-20',
  travel: 'Jan 15 – Jan 20, 2027', travelType: 'Package', priority: 'Medium', owner: 'PK',
  primaryContact: { name: 'Sarah Mitchell', role: 'Executive Assistant to CEO' },
  expectedCloseDate: '2026-12-20',
  description: 'Corporate leadership retreat for Northstar Consulting, including flights, hotel accommodation, airport transfers, and dedicated travel support.',
  tripDetails: ['Round-trip flights to Vancouver', 'Hotel accommodation (5 nights, 4-star hotel)', 'Airport transfers'],
  additionalRequests: ['Meeting space for one half-day', 'Private meeting room for leadership sessions', 'Group dinner reservation for 12 guests'],
  checklist: [
    { title: 'Confirm travel dates and destination', status: 'To Do' },
    { title: 'Confirm travel requirements', status: 'To Do' },
    { title: 'Prepare proposal', status: 'To Do' },
    { title: 'Send proposal to client', status: 'To Do' },
    { title: 'Follow up with the client', status: 'To Do' },
    { title: 'Schedule client Review', status: 'To Do' },
  ],
  task: 'Review travel request', activity: [{ title: 'Opportunity created' }],
}

export const boardDeals: Deal[] = [...sampleCards.map(([stage, travelType, priority, company, opportunity, value, travellers, destination, travel, owner, task, timing], index) => {
  const dashboardDeal = deals.find(deal => deal.company === company)
  const id = dashboardDeal?.id ?? `pipeline-${index}`
  return {
    id, company, opportunity, value, travellers, destination, travel, owner, task, timing, stage, travelType, priority,
    ...dashboardDeal,
    ...demoTravelDetails[id],
    ...sampleDealDetails[id],
  }
}), northstar]

export const northstarDemo: Deal = {
  ...northstar,
  stage: 'Proposal',
  stageTrail: ['New Inquiry', 'Qualified'],
  task: 'Follow up with the client',
  nextStepDue: '2026-12-10',
  stageNotes: { Proposal: 'The proposal has been sent to the client and is awaiting a response.' },
}

export const demoAwaitingResponse = new Set(['horizon', 'pipeline-8', 'atlas', 'pipeline-10'])

// Prior-period fixture for the December 2026 demonstration. These changes
// describe individual records so the Dashboard can calculate each comparison.
export const priorDemoDeals: Deal[] = boardDeals
  .filter(deal => !['pipeline-2', 'pipeline-3', 'pipeline-14'].includes(deal.id))
  .map(deal => deal.id === 'atlas' ? { ...deal, value: '$38,500' } : deal)

export function proposalExample(dealId: string, today = new Date()): Partial<ProposalDraft> | undefined {
  if (dealId !== northstar.id) return
  const validUntil = new Date(today)
  validUntil.setDate(validUntil.getDate() + 10)
  return {
    proposalType: 'Corporate Travel', validUntil: calendarDate(validUntil),
    selected: ['flights', 'transfer', 'hotel', 'support'],
    details: { hotel: '5 nights, 4-star hotel' },
    prices: { flights: '6000', transfer: '1000', hotel: '7500', support: '500' },
    paymentTerms: '50% deposit, 50% before departure',
    introduction: 'We’re pleased to present a customized travel proposal for Northstar Consulting’s Corporate Leadership Retreat in Vancouver, including round-trip flights, hotel accommodation, airport transfers, and dedicated support throughout your trip.',
  }
}

export const owners: Record<string, string> = { PK: 'Peter Kabel', SB: 'Sam Brown' }
